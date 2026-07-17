const { supabaseAdmin } = require('../config/supabase');
const { generateInterviewQuestions, evaluateAnswer, generateInterviewFeedback } = require('../services/interviewService');

const MIN_QUESTIONS = 8;
const PASS_SCORE = 70; // 70% to pass
const MAX_ATTEMPTS = 3;
const COOLDOWN_HOURS = 24;

// POST /api/interviews/generate
async function generateInterview(req, res) {
  const userId = req.user.id;
  const { learning_plan_id } = req.body;

  if (!learning_plan_id) return res.status(400).json({ error: 'learning_plan_id is required.' });

  try {
    const { data: plan, error: planErr } = await supabaseAdmin
      .from('learning_plans')
      .select(`*, analyses(*, jobs(*), profiles(*))`)
      .eq('id', learning_plan_id)
      .eq('profile_id', userId)
      .single();

    if (planErr || !plan) return res.status(404).json({ error: 'Learning plan not found.' });

    // Check attempt count
    const { count } = await supabaseAdmin
      .from('mock_interviews')
      .select('*', { count: 'exact', head: true })
      .eq('learning_plan_id', learning_plan_id)
      .eq('profile_id', userId);

    if ((count || 0) >= MAX_ATTEMPTS) {
      // Check if cooldown is over
      const { data: lastInterview } = await supabaseAdmin
        .from('mock_interviews')
        .select('cooldown_until')
        .eq('learning_plan_id', learning_plan_id)
        .eq('profile_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (lastInterview?.cooldown_until && new Date(lastInterview.cooldown_until) > new Date()) {
        return res.status(429).json({
          error: 'Maximum attempts reached. Please wait for the cooldown period.',
          cooldown_until: lastInterview.cooldown_until,
        });
      }
    }

    // Get completed learning resources
    const { data: progress } = await supabaseAdmin
      .from('learning_progress')
      .select('resource_title, resource_type')
      .eq('learning_plan_id', learning_plan_id)
      .eq('is_completed', true);

    const { data: profile } = await supabaseAdmin.from('profiles').select('experience_level').eq('id', userId).single();

    // Generate questions
    const questions = await generateInterviewQuestions({
      skillName: plan.skill_name,
      experienceLevel: profile?.experience_level,
      targetJobRole: plan.analyses?.jobs?.title,
      jobDescription: plan.analyses?.jobs?.description,
      completedResources: (progress || []).map(p => p.resource_title),
      userProjects: [],
    });

    // Create interview record
    const { data: interview, error: interviewErr } = await supabaseAdmin
      .from('mock_interviews')
      .insert({
        profile_id: userId,
        learning_plan_id,
        skill_name: plan.skill_name,
        target_job_role: plan.analyses?.jobs?.title,
        status: 'generated',
        total_questions: questions.length,
        attempt_number: (count || 0) + 1,
      })
      .select()
      .single();

    if (interviewErr) return res.status(500).json({ error: 'Failed to create interview.' });

    // Save questions
    const questionRows = questions.map(q => ({ ...q, interview_id: interview.id }));
    await supabaseAdmin.from('interview_questions').insert(questionRows);

    res.status(201).json({ interview, questions });
  } catch (err) {
    console.error('[InterviewController] Generate error:', err.message);
    res.status(500).json({ error: 'Failed to generate interview.' });
  }
}

// GET /api/interviews/:id
async function getInterview(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const { data: interview, error } = await supabaseAdmin
      .from('mock_interviews')
      .select(`*, interview_questions(*)`)
      .eq('id', id)
      .eq('profile_id', userId)
      .single();

    if (error || !interview) return res.status(404).json({ error: 'Interview not found.' });

    // Don't expose correct_answer until submitted
    if (interview.status !== 'evaluated' && interview.status !== 'passed' && interview.status !== 'failed') {
      interview.interview_questions = interview.interview_questions.map(q => ({
        ...q, correct_answer: undefined
      }));
    }

    res.json({ interview });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch interview.' });
  }
}

// POST /api/interviews/:id/start
async function startInterview(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    // Create attempt record
    const { data: attempt } = await supabaseAdmin
      .from('interview_attempts')
      .insert({ interview_id: id, profile_id: userId, attempt_number: 1, status: 'in-progress' })
      .select()
      .single();

    await supabaseAdmin
      .from('mock_interviews')
      .update({ status: 'in-progress', started_at: new Date().toISOString() })
      .eq('id', id)
      .eq('profile_id', userId);

    res.json({ attempt, message: 'Interview started.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start interview.' });
  }
}

// POST /api/interviews/:id/answer — Save a single answer (real-time)
async function submitAnswer(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { attempt_id, question_id, answer_text, selected_option } = req.body;

  if (!attempt_id || !question_id) return res.status(400).json({ error: 'attempt_id and question_id are required.' });

  try {
    const { data: question } = await supabaseAdmin
      .from('interview_questions')
      .select('*')
      .eq('id', question_id)
      .single();

    if (!question) return res.status(404).json({ error: 'Question not found.' });

    await supabaseAdmin.from('interview_answers').upsert({
      interview_id: id,
      attempt_id,
      question_id,
      profile_id: userId,
      answer_text,
      selected_option,
      max_score: question.max_score,
    }, { onConflict: 'attempt_id,question_id' });

    // Update answered count
    const { count } = await supabaseAdmin
      .from('interview_answers')
      .select('*', { count: 'exact', head: true })
      .eq('attempt_id', attempt_id);

    await supabaseAdmin
      .from('mock_interviews')
      .update({ answered_questions: count })
      .eq('id', id);

    res.json({ message: 'Answer saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save answer.' });
  }
}

// POST /api/interviews/:id/submit — Submit and evaluate all answers
async function submitInterview(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { attempt_id } = req.body;

  try {
    // Get interview, questions, and answers
    const { data: interview } = await supabaseAdmin
      .from('mock_interviews')
      .select('*, learning_plan_id, skill_name')
      .eq('id', id)
      .eq('profile_id', userId)
      .single();

    if (!interview) return res.status(404).json({ error: 'Interview not found.' });

    const { data: questions } = await supabaseAdmin
      .from('interview_questions')
      .select('*')
      .eq('interview_id', id)
      .order('question_number');

    const { data: answers } = await supabaseAdmin
      .from('interview_answers')
      .select('*')
      .eq('attempt_id', attempt_id);

    const { data: profile } = await supabaseAdmin.from('profiles').select('experience_level').eq('id', userId).single();

    // Evaluate each answer with Gemini
    const evaluationResults = [];
    for (const question of questions) {
      const answer = answers?.find(a => a.question_id === question.id);
      const evaluation = await evaluateAnswer({
        questionText: question.question_text,
        questionType: question.question_type,
        correctAnswer: question.correct_answer,
        userAnswer: answer?.answer_text || answer?.selected_option || '',
        skillName: interview.skill_name,
        experienceLevel: profile?.experience_level,
      });

      // Update answer with evaluation
      await supabaseAdmin
        .from('interview_answers')
        .update({
          score: evaluation.score,
          technical_correctness: evaluation.technical_correctness,
          concept_clarity: evaluation.concept_clarity,
          practical_understanding: evaluation.practical_understanding,
          relevance: evaluation.relevance,
          completeness: evaluation.completeness,
          communication_quality: evaluation.communication_quality,
          correct_points: evaluation.correct_points,
          missing_points: evaluation.missing_points,
          improved_answer: evaluation.improved_answer,
          ai_evaluation: evaluation,
        })
        .eq('attempt_id', attempt_id)
        .eq('question_id', question.id);

      evaluationResults.push({ question, evaluation });
    }

    // Calculate overall score
    const totalMaxScore = questions.reduce((sum, q) => sum + (q.max_score || 10), 0);
    const totalScore = evaluationResults.reduce((sum, r) => sum + (r.evaluation.score || 0), 0);
    const overallScorePercent = Math.round((totalScore / totalMaxScore) * 100);
    const passed = overallScorePercent >= PASS_SCORE;

    // Generate final feedback
    const feedback = await generateInterviewFeedback({
      skillName: interview.skill_name,
      questions,
      answers: evaluationResults.map(r => r.evaluation),
      overallScore: overallScorePercent,
      passed,
    });

    const cooldownUntil = passed ? null : new Date(Date.now() + COOLDOWN_HOURS * 60 * 60 * 1000).toISOString();

    // Update interview status
    await supabaseAdmin
      .from('mock_interviews')
      .update({
        status: passed ? 'passed' : 'failed',
        overall_score: overallScorePercent,
        passed,
        submitted_at: new Date().toISOString(),
        evaluated_at: new Date().toISOString(),
        cooldown_until: cooldownUntil,
        ai_feedback: feedback,
      })
      .eq('id', id);

    // Update attempt
    await supabaseAdmin
      .from('interview_attempts')
      .update({ status: 'evaluated', total_score: overallScorePercent, passed, submitted_at: new Date().toISOString(), evaluated_at: new Date().toISOString() })
      .eq('id', attempt_id);

    if (passed) {
      // BACKEND ONLY: Mark skill as verified
      await verifySkillAfterPass(userId, interview.skill_name, overallScorePercent, interview.learning_plan_id);
    } else {
      // Update learning plan status
      await supabaseAdmin
        .from('learning_plans')
        .update({ status: 'not-started', updated_at: new Date().toISOString() })
        .eq('id', interview.learning_plan_id);
    }

    res.json({
      passed,
      overallScore: overallScorePercent,
      feedback,
      evaluations: evaluationResults,
      cooldown_until: cooldownUntil,
    });
  } catch (err) {
    console.error('[InterviewController] Submit error:', err.message);
    res.status(500).json({ error: 'Failed to evaluate interview.' });
  }
}

/**
 * BACKEND-ONLY: Verify skill after passing mock interview.
 * Frontend cannot directly trigger this.
 */
async function verifySkillAfterPass(userId, skillName, score, learningPlanId) {
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(); // 1 year

  // Update user_skills — upsert verified status
  await supabaseAdmin
    .from('user_skills')
    .upsert({
      profile_id: userId,
      skill_name: skillName,
      source: 'mock-interview-verified',
      status: 'verified',
      verified_at: now,
      verification_score: score,
      expires_at: expiresAt,
      updated_at: now,
    }, { onConflict: 'profile_id,skill_name,source' });

  // Update learning plan to verified
  await supabaseAdmin
    .from('learning_plans')
    .update({ status: 'verified', completed_at: now, updated_at: now })
    .eq('id', learningPlanId);

  // Update skill gap to closed
  const { data: plan } = await supabaseAdmin
    .from('learning_plans')
    .select('skill_gap_id, analysis_id')
    .eq('id', learningPlanId)
    .single();

  if (plan?.skill_gap_id) {
    await supabaseAdmin
      .from('analysis_skill_gaps')
      .update({ status: 'verified', updated_at: now })
      .eq('id', plan.skill_gap_id);
  }

  // Check if eligibility conditions are met for resume regeneration
  if (plan?.analysis_id) {
    await checkRegenerationEligibility(userId, plan.analysis_id);
  }

  // Create notification
  await supabaseAdmin.from('notifications').insert({
    profile_id: userId,
    type: 'skill_verified',
    title: `${skillName} — Verified! ✅`,
    message: `You passed the mock interview with a score of ${score}%. ${skillName} has been added to your verified skills.`,
    action_url: '/profile',
  });

  // Log activity
  await supabaseAdmin.from('user_activity').insert({
    profile_id: userId,
    activity_type: 'skill_verified',
    title: `${skillName} verified`,
    description: `Passed mock interview with ${score}%`,
    metadata: { skillName, score },
  });
}

/**
 * BACKEND-ONLY: Check if regeneration is now eligible.
 */
async function checkRegenerationEligibility(userId, analysisId) {
  // Count mandatory missing skills
  const { data: mandatoryGaps } = await supabaseAdmin
    .from('analysis_skill_gaps')
    .select('id, skill_name, status')
    .eq('analysis_id', analysisId)
    .eq('gap_type', 'missing-mandatory');

  const verifiedMandatory = (mandatoryGaps || []).filter(g => g.status === 'verified');
  const isEligible = verifiedMandatory.length > 0; // At least 1 mandatory verified

  const verifiedSkills = verifiedMandatory.map(g => g.skill_name);

  await supabaseAdmin
    .from('resume_regeneration_eligibility')
    .upsert({
      profile_id: userId,
      analysis_id: analysisId,
      is_eligible: isEligible,
      eligibility_reason: isEligible
        ? `${verifiedSkills.length} mandatory skill(s) verified: ${verifiedSkills.join(', ')}`
        : 'No mandatory skills verified yet.',
      verified_skills: verifiedSkills,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'profile_id,analysis_id' });

  if (isEligible) {
    await supabaseAdmin.from('notifications').insert({
      profile_id: userId,
      type: 'regen_eligible',
      title: 'Resume Regeneration Available! 🎉',
      message: `You've verified ${verifiedSkills.length} skill(s). You can now regenerate your resume!`,
      action_url: '/resume-generator',
    });
  }
}

// GET /api/interviews/:id/result
async function getInterviewResult(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const { data: interview } = await supabaseAdmin
      .from('mock_interviews')
      .select(`*, interview_questions(*, interview_answers(*))`)
      .eq('id', id)
      .eq('profile_id', userId)
      .single();

    if (!interview) return res.status(404).json({ error: 'Interview not found.' });
    res.json({ interview });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch interview result.' });
  }
}

module.exports = { generateInterview, getInterview, startInterview, submitAnswer, submitInterview, getInterviewResult };

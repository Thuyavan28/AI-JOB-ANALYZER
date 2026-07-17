const { supabaseAdmin } = require('../config/supabase');
const { analyzeResumeVsJob } = require('../services/analysisEngine');
const { generateLearningRoadmap } = require('../services/resumeReGenerator');
const { parseResume } = require('../services/resumeParser');

// POST /api/analyses — Run a new analysis
async function createAnalysis(req, res) {
  const userId = req.user.id;
  const { resume_id, job_id } = req.body;

  if (!resume_id || !job_id) {
    return res.status(400).json({ error: 'resume_id and job_id are required.' });
  }

  try {
    // Fetch resume, job, and profile
    const [resumeResult, jobResult, profileResult] = await Promise.all([
      supabaseAdmin.from('resumes').select('*').eq('id', resume_id).eq('profile_id', userId).single(),
      supabaseAdmin.from('jobs').select('*').eq('id', job_id).eq('profile_id', userId).single(),
      supabaseAdmin.from('profiles').select('*').eq('id', userId).single(),
    ]);

    if (resumeResult.error || !resumeResult.data) return res.status(404).json({ error: 'Resume not found.' });
    if (jobResult.error || !jobResult.data) return res.status(404).json({ error: 'Job not found.' });

    // If resume extraction failed or is pending, attempt to re-parse it now
    const resume = resumeResult.data;
    if (!resume.extracted_data || resume.extraction_status !== 'completed') {
      try {
        console.log('[AnalysisController] Resume not parsed yet, fetching and parsing now...');
        const fileRes = await fetch(resume.file_url);
        const buffer = Buffer.from(await fileRes.arrayBuffer());
        const extracted = await parseResume(buffer, resume.file_type);
        await supabaseAdmin
          .from('resumes')
          .update({ extracted_data: extracted, extraction_status: 'completed', updated_at: new Date().toISOString() })
          .eq('id', resume_id);
        resumeResult.data.extracted_data = extracted;
        resumeResult.data.extraction_status = 'completed';
        console.log('[AnalysisController] Re-parse complete via', extracted._parsed_by || 'unknown');
      } catch (parseErr) {
        // Even if re-parse fails, create a minimal extracted_data so analysis can proceed
        console.error('[AnalysisController] Re-parse failed, using empty fallback:', parseErr.message);
        resumeResult.data.extracted_data = {
          skills: [], soft_skills: [], experience: [], projects: [],
          education: [], summary: '', _parsed_by: 'empty-fallback',
          _raw_text: '',
        };
        resumeResult.data.extraction_status = 'completed';
      }
    }

    // Create pending analysis record
    const { data: analysis, error: createError } = await supabaseAdmin
      .from('analyses')
      .insert({ profile_id: userId, resume_id, job_id, status: 'processing' })
      .select()
      .single();

    if (createError) return res.status(500).json({ error: 'Failed to create analysis record.' });

    // Run analysis asynchronously and respond immediately
    runAnalysisAsync(analysis.id, userId, resumeResult.data, jobResult.data, profileResult.data);

    res.status(202).json({
      analysis: { id: analysis.id, status: 'processing' },
      message: 'Analysis started. Poll /api/analyses/:id for results.',
    });
  } catch (err) {
    console.error('[AnalysisController] Error:', err.message);
    res.status(500).json({ error: 'Failed to start analysis.' });
  }
}

async function runAnalysisAsync(analysisId, userId, resume, job, profile) {
  try {
    const resumeData = resume.extracted_data;
    let jobData = job.parsed_data;

    // Guard: if job was never parsed by AI, build minimal fallback from raw job fields
    if (!jobData || !jobData.technical_skills) {
      console.warn('[AnalysisController] jobData is null/incomplete — using fallback job data');
      jobData = {
        required_role: job.job_title || job.required_role || 'Unknown Role',
        technical_skills: { mandatory: [], preferred: [] },
        soft_skills: [],
        ats_keywords: [],
        required_experience_years: null,
        domain_knowledge: [],
        description: job.description || '',
      };
    }

    const result = await analyzeResumeVsJob(resumeData, jobData, profile);

    // Update analysis record
    await supabaseAdmin
      .from('analyses')
      .update({
        status: 'completed',
        overall_score: result.overallScore,
        technical_skills_score: result.scores.technicalSkills,
        experience_score: result.scores.experience,
        projects_score: result.scores.projects,
        semantic_compatibility_score: result.scores.semanticCompatibility,
        keywords_score: result.scores.keywords,
        education_score: result.scores.education,
        soft_skills_score: result.scores.softSkills,
        detected_resume_role: result.detectedResumeRole,
        target_job_role: result.targetJobRole,
        role_compatibility: result.roleCompatibility,
        is_role_mismatch: result.isRoleMismatch,
        score_label: result.scoreLabel,
        raw_ai_response: result,
        updated_at: new Date().toISOString(),
      })
      .eq('id', analysisId);

    // Save skill gaps
    const skillGapRows = [
      ...result.matchedSkills.map(s => ({
        analysis_id: analysisId,
        profile_id: userId,
        skill_name: s,
        gap_type: 'exact-match',
        requirement_level: 'mandatory',
        confidence: 1.0,
        status: 'closed',
      })),
      ...result.semanticMatches.map(m => ({
        analysis_id: analysisId,
        profile_id: userId,
        skill_name: m.jobSkill,
        gap_type: 'semantically-matched',
        requirement_level: 'mandatory',
        confidence: m.confidence,
        semantic_explanation: m.explanation,
        status: 'closed',
      })),
      ...result.missingMandatorySkills.map(s => ({
        analysis_id: analysisId,
        profile_id: userId,
        skill_name: s,
        gap_type: 'missing-mandatory',
        requirement_level: 'mandatory',
        confidence: 1.0,
        status: 'open',
      })),
      ...result.missingPreferredSkills.map(s => ({
        analysis_id: analysisId,
        profile_id: userId,
        skill_name: s,
        gap_type: 'missing-preferred',
        requirement_level: 'preferred',
        confidence: 1.0,
        status: 'open',
      })),
      ...result.transferableSkills.map(s => ({
        analysis_id: analysisId,
        profile_id: userId,
        skill_name: s,
        gap_type: 'transferable',
        confidence: 0.8,
        status: 'closed',
      })),
      ...result.missingKeywords.map(s => ({
        analysis_id: analysisId,
        profile_id: userId,
        skill_name: s,
        gap_type: 'missing-keyword',
        confidence: 1.0,
        status: 'open',
      })),
    ];

    if (skillGapRows.length) {
      await supabaseAdmin.from('analysis_skill_gaps').insert(skillGapRows);
    }

    // Generate learning roadmap for missing mandatory skills
    if (result.missingMandatorySkills.length > 0) {
      const roadmapData = await generateLearningRoadmap({
        missingSkills: [
          ...result.missingMandatorySkills.map(s => ({ skill: s, level: 'mandatory' })),
          ...result.missingPreferredSkills.map(s => ({ skill: s, level: 'preferred' })),
        ],
        resumeData: resume.extracted_data,
        jobData: job.parsed_data,
        experienceLevel: profile?.experience_level,
      });

      // Create learning plans
      const missingGaps = await supabaseAdmin
        .from('analysis_skill_gaps')
        .select('id, skill_name')
        .eq('analysis_id', analysisId)
        .in('gap_type', ['missing-mandatory', 'missing-preferred']);

      const gapMap = {};
      (missingGaps.data || []).forEach(g => { gapMap[g.skill_name] = g.id; });

      const planRows = (roadmapData.roadmap || []).map(item => ({
        profile_id: userId,
        analysis_id: analysisId,
        skill_gap_id: gapMap[item.skill_name],
        skill_name: item.skill_name,
        priority: item.priority,
        difficulty: item.difficulty,
        estimated_hours: item.estimated_hours,
        reason: item.reason,
        prerequisite_skills: item.prerequisite_skills || [],
        status: 'not-started',
      })).filter(p => p.skill_gap_id);

      if (planRows.length) {
        const { data: insertedPlans } = await supabaseAdmin.from('learning_plans').insert(planRows).select();

        // ====== AUTO-GENERATE MOCK INTERVIEWS ======
        if (insertedPlans && insertedPlans.length > 0) {
          const { generateInterviewQuestions } = require('../services/interviewService');
          console.log(`[AnalysisController] Generating mock interviews for ${insertedPlans.length} skills...`);
          
          for (const plan of insertedPlans) {
            try {
              const { data: interview } = await supabaseAdmin.from('mock_interviews').insert({
                profile_id: userId,
                learning_plan_id: plan.id,
                skill_name: plan.skill_name,
                target_job_role: result.targetJobRole,
                status: 'generated'
              }).select().single();

              if (interview) {
                const questions = await generateInterviewQuestions({
                  skillName: plan.skill_name,
                  experienceLevel: profile?.experience_level,
                  targetJobRole: result.targetJobRole,
                  jobDescription: job.description || jobData.description,
                  completedResources: [],
                  userProjects: profile?.projects || []
                });
                
                const questionRows = questions.map((q, i) => ({
                  interview_id: interview.id,
                  question_number: q.question_number || (i + 1),
                  question_text: q.question_text,
                  question_type: q.question_type,
                  options: q.options || null,
                  correct_answer: q.correct_answer || null,
                  max_score: q.max_score || 10,
                  difficulty: q.difficulty || 'medium',
                  concept_being_tested: q.concept_being_tested,
                  is_mandatory_practical: !!q.is_mandatory_practical
                }));
                
                await supabaseAdmin.from('interview_questions').insert(questionRows);
                await supabaseAdmin.from('mock_interviews').update({ total_questions: questionRows.length }).eq('id', interview.id);
              }
            } catch (intErr) {
              console.error(`[AnalysisController] Failed to generate interview for ${plan.skill_name}:`, intErr.message);
            }
          }
        }
        // ===========================================
      }
    }

    // Create notification
    await supabaseAdmin.from('notifications').insert({
      profile_id: userId,
      type: 'analysis_done',
      title: 'Analysis Complete',
      message: `Your resume scored ${result.overallScore}% against the job (${result.scoreLabel}).`,
      action_url: `/skill-gaps`,
    });

    // Log activity
    await supabaseAdmin.from('user_activity').insert({
      profile_id: userId,
      activity_type: 'analysis_completed',
      title: 'Resume analysis completed',
      description: `Overall match: ${result.overallScore}% (${result.scoreLabel})`,
      metadata: { analysisId, overallScore: result.overallScore },
    });
  } catch (err) {
    console.error('[AnalysisController] Async analysis failed:', err.message);
    await supabaseAdmin.from('analyses').update({ status: 'failed' }).eq('id', analysisId);
  }
}

// GET /api/analyses
async function getAnalyses(req, res) {
  const userId = req.user.id;
  try {
    const { data, error } = await supabaseAdmin
      .from('analyses')
      .select(`*, resumes(original_filename), jobs(title, company)`)
      .eq('profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ analyses: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analyses.' });
  }
}

// GET /api/analyses/:id
async function getAnalysis(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const [analysisResult, gapsResult, plansResult] = await Promise.all([
      supabaseAdmin.from('analyses').select(`*, resumes(*), jobs(*)`).eq('id', id).eq('profile_id', userId).single(),
      supabaseAdmin.from('analysis_skill_gaps').select('*').eq('analysis_id', id),
      supabaseAdmin.from('learning_plans').select('*').eq('analysis_id', id),
    ]);

    if (analysisResult.error || !analysisResult.data) return res.status(404).json({ error: 'Analysis not found.' });

    res.json({
      analysis: analysisResult.data,
      skillGaps: gapsResult.data || [],
      learningPlans: plansResult.data || [],
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analysis.' });
  }
}

module.exports = { createAnalysis, getAnalyses, getAnalysis };

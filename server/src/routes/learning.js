const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');

// GET /api/learning/roadmap/:analysisId
router.get('/roadmap/:analysisId', async (req, res) => {
  const userId = req.user.id;
  const { analysisId } = req.params;
  try {
    const { data: plans, error } = await supabaseAdmin
      .from('learning_plans')
      .select(`*, analysis_skill_gaps(skill_name, gap_type, semantic_explanation)`)
      .eq('analysis_id', analysisId)
      .eq('profile_id', userId)
      .order('priority', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });

    // Get learning resources for each skill
    const skillNames = plans.map(p => p.skill_name);
    const { data: resources } = await supabaseAdmin
      .from('learning_resources')
      .select('*')
      .in('skill_name', skillNames);

    // Group resources by skill
    const resourceMap = {};
    for (const r of (resources || [])) {
      if (!resourceMap[r.skill_name]) resourceMap[r.skill_name] = [];
      resourceMap[r.skill_name].push(r);
    }

    const roadmap = plans.map(plan => ({
      ...plan,
      resources: resourceMap[plan.skill_name] || [],
    }));

    res.json({ roadmap });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch roadmap.' });
  }
});

// POST /api/learning/generate/:analysisId
// On-demand roadmap generation — uses keys 4 & 5 in parallel
router.post('/generate/:analysisId', async (req, res) => {
  const userId = req.user.id;
  const { analysisId } = req.params;
  try {
    // Check if roadmap already exists
    const { data: existing } = await supabaseAdmin
      .from('learning_plans')
      .select('id')
      .eq('analysis_id', analysisId)
      .eq('profile_id', userId)
      .limit(1);

    if (existing && existing.length > 0) {
      return res.json({ message: 'Roadmap already exists.', already_exists: true });
    }

    // Fetch the analysis + skill gaps
    const { data: analysis, error: aErr } = await supabaseAdmin
      .from('analyses')
      .select('*, jobs(*)')
      .eq('id', analysisId)
      .eq('profile_id', userId)
      .single();

    if (aErr || !analysis) return res.status(404).json({ error: 'Analysis not found.' });

    const { data: gaps } = await supabaseAdmin
      .from('analysis_skill_gaps')
      .select('id, skill_name, gap_type')
      .eq('analysis_id', analysisId)
      .in('gap_type', ['missing-mandatory', 'missing-preferred', 'missing-keyword']);

    const { data: profile } = await supabaseAdmin.from('profiles').select('*').eq('id', userId).single();
    const { data: resume } = await supabaseAdmin.from('resumes').select('extracted_data').eq('profile_id', userId).eq('is_primary', true).single();

    const missingSkills = (gaps || []).map(g => ({
      skill: g.skill_name,
      level: g.gap_type === 'missing-keyword' ? 'keyword' : g.gap_type === 'missing-mandatory' ? 'mandatory' : 'preferred',
    }));

    // If score is < 100, we ALWAYS generate a roadmap with an ATS optimization step
    if (analysis.overall_score < 100) {
      missingSkills.push({
        skill: 'Resume & ATS Optimization',
        level: 'critical-meta',
        id: 'meta-ats' // pseudo-id
      });
    }

    if (missingSkills.length === 0) {
      return res.json({ message: 'No missing skills or optimizations needed! 🎉', roadmap: [] });
    }

    console.log(`[Learning] Generating roadmap for analysis ${analysisId}: ${missingSkills.length} items`);

    // Fire parallel generation
    const { generateRoadmapParallel } = require('../services/geminiManager');
    const roadmapData = await generateRoadmapParallel({
      missingSkills,
      resumeData: resume?.extracted_data || {},
      jobData: analysis.jobs || {},
      experienceLevel: profile?.experience_level,
    });

    // Build gap map for linking
    const gapMap = {};
    (gaps || []).forEach(g => { gapMap[g.skill_name] = g.id; });

    const planRows = (roadmapData.roadmap || []).map((item, i) => ({
      profile_id: userId,
      analysis_id: analysisId,
      skill_gap_id: gapMap[item.skill_name],
      skill_name: item.skill_name,
      priority: item.priority || 'medium',
      difficulty: item.difficulty || 'intermediate',
      estimated_hours: item.estimated_hours || 20,
      reason: item.reason || '',
      prerequisite_skills: item.prerequisite_skills || [],
      status: 'not-started',
    }));

    if (planRows.length > 0) {
      await supabaseAdmin.from('learning_plans').insert(planRows);
    }

    // Return newly created roadmap
    const { data: newPlans } = await supabaseAdmin
      .from('learning_plans')
      .select('*')
      .eq('analysis_id', analysisId)
      .eq('profile_id', userId)
      .order('priority', { ascending: true });

    res.json({ roadmap: newPlans || [], generated: true, message: `Roadmap generated: ${planRows.length} skills planned!` });
  } catch (err) {
    console.error('[Learning] Generate roadmap error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to generate roadmap.' });
  }
});

// POST /api/learning/start
router.post('/start', async (req, res) => {
  const userId = req.user.id;
  const { learning_plan_id } = req.body;
  try {
    const { data, error } = await supabaseAdmin
      .from('learning_plans')
      .update({ status: 'in-progress', started_at: new Date().toISOString() })
      .eq('id', learning_plan_id)
      .eq('profile_id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Update user_skills status to 'learning'
    await supabaseAdmin
      .from('user_skills')
      .upsert({
        profile_id: userId,
        skill_name: data.skill_name,
        source: 'self-declared',
        status: 'learning',
      }, { onConflict: 'profile_id,skill_name,source' });

    await supabaseAdmin.from('user_activity').insert({
      profile_id: userId,
      activity_type: 'learning_started',
      title: `Started learning ${data.skill_name}`,
      description: `Learning plan activated for ${data.skill_name}`,
    });

    res.json({ plan: data, message: `Started learning ${data.skill_name}` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start learning.' });
  }
});

// PUT /api/learning/:id/progress
router.put('/:id/progress', async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { resource_id, resource_title, resource_type, is_completed, notes, completion_percentage } = req.body;

  try {
    const { data, error } = await supabaseAdmin
      .from('learning_progress')
      .upsert({
        learning_plan_id: id,
        profile_id: userId,
        resource_id,
        resource_title,
        resource_type,
        is_completed,
        notes,
        completion_percentage,
        completed_at: is_completed ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'learning_plan_id,resource_id' })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ progress: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update progress.' });
  }
});

// POST /api/learning/:id/complete
router.post('/:id/complete', async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const { data, error } = await supabaseAdmin
      .from('learning_plans')
      .update({ status: 'ready-for-interview', updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('profile_id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Update skill status to interview-pending
    await supabaseAdmin
      .from('user_skills')
      .update({ status: 'interview-pending', updated_at: new Date().toISOString() })
      .eq('profile_id', userId)
      .eq('skill_name', data.skill_name);

    await supabaseAdmin.from('notifications').insert({
      profile_id: userId,
      type: 'interview_ready',
      title: `Ready for ${data.skill_name} Interview! 🎯`,
      message: `You've completed the learning material. Take the mock interview to verify your skill.`,
      action_url: '/mock-interviews',
    });

    res.json({ plan: data, message: 'Learning completed. You can now take the mock interview.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark learning complete.' });
  }
});

// POST /api/learning/:id/evidence
router.post('/:id/evidence', async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { github_url, evidence_url } = req.body;
  try {
    await supabaseAdmin
      .from('learning_progress')
      .update({ github_project_url: github_url, evidence_url, updated_at: new Date().toISOString() })
      .eq('learning_plan_id', id)
      .eq('profile_id', userId);

    res.json({ message: 'Evidence saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save evidence.' });
  }
});

module.exports = router;

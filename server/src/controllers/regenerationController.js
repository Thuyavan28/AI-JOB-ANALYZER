const { supabaseAdmin } = require('../config/supabase');
const { generateImprovedResume } = require('../services/resumeReGenerator');
const { v4: uuidv4 } = require('uuid');

// GET /api/resume-regeneration/eligibility/:analysisId
async function getEligibility(req, res) {
  const userId = req.user.id;
  const { analysisId } = req.params;
  try {
    const { data, error } = await supabaseAdmin
      .from('resume_regeneration_eligibility')
      .select('*')
      .eq('profile_id', userId)
      .eq('analysis_id', analysisId)
      .single();

    if (error || !data) {
      return res.json({ is_eligible: false, eligibility_reason: 'No verified skills yet.', verified_skills: [] });
    }

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to check eligibility.' });
  }
}

// POST /api/resume-regeneration/preview
async function previewRegeneration(req, res) {
  const userId = req.user.id;
  const { analysis_id, resume_id, user_confirmed_data } = req.body;

  if (!analysis_id || !resume_id) {
    return res.status(400).json({ error: 'analysis_id and resume_id are required.' });
  }

  try {
    // Check eligibility from DB — never trust frontend
    const { data: eligibility } = await supabaseAdmin
      .from('resume_regeneration_eligibility')
      .select('*')
      .eq('profile_id', userId)
      .eq('analysis_id', analysis_id)
      .single();

    if (!eligibility?.is_eligible) {
      return res.status(403).json({ error: 'Not eligible for resume regeneration yet.' });
    }

    if (eligibility.opportunity_used) {
      return res.status(403).json({ error: 'Resume regeneration opportunity already used for this analysis.' });
    }

    // Fetch resume and job data
    const { data: resume } = await supabaseAdmin.from('resumes').select('*').eq('id', resume_id).eq('profile_id', userId).single();
    const { data: analysis } = await supabaseAdmin.from('analyses').select('*, jobs(*)').eq('id', analysis_id).eq('profile_id', userId).single();

    if (!resume || !analysis) return res.status(404).json({ error: 'Resume or analysis not found.' });

    // Get only VERIFIED skills from DB — backend verified list only
    const { data: verifiedSkills } = await supabaseAdmin
      .from('user_skills')
      .select('skill_name')
      .eq('profile_id', userId)
      .eq('status', 'verified');

    const verifiedSkillNames = (verifiedSkills || []).map(s => s.skill_name);

    // Generate preview
    const improved = await generateImprovedResume({
      originalResume: resume.extracted_data,
      jobData: analysis.jobs?.parsed_data,
      verifiedSkills: verifiedSkillNames,
      userConfirmedData: user_confirmed_data || {},
    });

    // Save preview to regeneration history (status: preview)
    const { data: historyRecord } = await supabaseAdmin
      .from('resume_regeneration_history')
      .insert({
        profile_id: userId,
        analysis_id,
        original_resume_id: resume_id,
        eligibility_id: eligibility.id,
        newly_added_skills: improved.diff?.added_skills || [],
        added_keywords: improved.diff?.added_keywords || [],
        ai_diff: improved,
        status: 'preview',
      })
      .select()
      .single();

    res.json({
      preview_id: historyRecord.id,
      original_resume: resume.extracted_data,
      improved_resume: improved.improved_resume,
      diff: improved.diff,
      improvements_summary: improved.improvements_summary,
      verified_skills_added: verifiedSkillNames,
    });
  } catch (err) {
    console.error('[RegenController] Preview error:', err.message);
    res.status(500).json({ error: 'Failed to generate preview.' });
  }
}

// POST /api/resume-regeneration/generate — User confirms preview → save as new version
async function confirmRegeneration(req, res) {
  const userId = req.user.id;
  const { preview_id } = req.body;

  if (!preview_id) return res.status(400).json({ error: 'preview_id is required.' });

  try {
    const { data: history } = await supabaseAdmin
      .from('resume_regeneration_history')
      .select('*')
      .eq('id', preview_id)
      .eq('profile_id', userId)
      .single();

    if (!history) return res.status(404).json({ error: 'Preview not found.' });
    if (history.status !== 'preview') return res.status(400).json({ error: 'This preview has already been confirmed or failed.' });

    // Double-check eligibility opportunity not used
    const { data: eligibility } = await supabaseAdmin
      .from('resume_regeneration_eligibility')
      .select('*')
      .eq('id', history.eligibility_id)
      .single();

    if (eligibility?.opportunity_used) {
      return res.status(403).json({ error: 'Regeneration opportunity already used.' });
    }

    // Get version count
    const { count } = await supabaseAdmin
      .from('resumes')
      .select('*', { count: 'exact', head: true })
      .eq('profile_id', userId);

    // Create new resume record for the generated version
    const resumeId = uuidv4();
    const improvedResume = history.ai_diff?.improved_resume;

    const { data: newResume } = await supabaseAdmin
      .from('resumes')
      .insert({
        id: resumeId,
        profile_id: userId,
        original_filename: `SkillBridge_Generated_Resume_v${(count || 0) + 1}.json`,
        file_url: '', // JSON-stored resume, no file
        file_type: 'docx',
        is_generated: true,
        version_number: (count || 0) + 1,
        extracted_data: improvedResume,
        extraction_status: 'completed',
      })
      .select()
      .single();

    // Mark opportunity as used
    await supabaseAdmin
      .from('resume_regeneration_eligibility')
      .update({ opportunity_used: true, opportunity_used_at: new Date().toISOString() })
      .eq('id', eligibility.id);

    // Update history record
    await supabaseAdmin
      .from('resume_regeneration_history')
      .update({
        generated_resume_id: resumeId,
        status: 'generated',
        version_number: newResume.version_number,
        confirmed_at: new Date().toISOString(),
      })
      .eq('id', preview_id);

    // Log activity
    await supabaseAdmin.from('user_activity').insert({
      profile_id: userId,
      activity_type: 'resume_generated',
      title: 'Resume regenerated',
      description: `New resume version ${newResume.version_number} created with verified skills`,
    });

    res.json({
      resume: newResume,
      message: 'Resume regenerated successfully. Original resume preserved.',
    });
  } catch (err) {
    console.error('[RegenController] Confirm error:', err.message);
    res.status(500).json({ error: 'Failed to confirm regeneration.' });
  }
}

// GET /api/resume-regeneration/history
async function getRegenerationHistory(req, res) {
  const userId = req.user.id;
  try {
    const { data, error } = await supabaseAdmin
      .from('resume_regeneration_history')
      .select(`*, analyses(*, jobs(title, company)), resumes!original_resume_id(original_filename)`)
      .eq('profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ history: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch regeneration history.' });
  }
}

module.exports = { getEligibility, previewRegeneration, confirmRegeneration, getRegenerationHistory };

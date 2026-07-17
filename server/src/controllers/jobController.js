const { supabaseAdmin } = require('../config/supabase');
const { parseJobDescription } = require('../services/jobParser');

// POST /api/jobs
async function createJob(req, res) {
  const userId = req.user.id;
  const { title, company, location, description } = req.body;

  if (!title || !description) return res.status(400).json({ error: 'Job title and description are required.' });

  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .insert({ profile_id: userId, title, company, location, description, parsing_status: 'processing' })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    // Parse job description asynchronously
    parseJobAsync(data.id, description);

    res.status(201).json({ job: data, message: 'Job saved. Parsing in progress...' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save job.' });
  }
}

async function parseJobAsync(jobId, description) {
  try {
    const parsed = await parseJobDescription(description);
    await supabaseAdmin
      .from('jobs')
      .update({ parsed_data: parsed, parsing_status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', jobId);

    // Insert job skills
    const allSkills = [
      ...(parsed.technical_skills?.mandatory || []).map(s => ({ skill_name: s, requirement_level: 'mandatory' })),
      ...(parsed.technical_skills?.preferred || []).map(s => ({ skill_name: s, requirement_level: 'preferred' })),
      ...(parsed.technical_skills?.optional || []).map(s => ({ skill_name: s, requirement_level: 'optional' })),
    ];

    if (allSkills.length) {
      await supabaseAdmin
        .from('job_skills')
        .insert(allSkills.map(s => ({ job_id: jobId, ...s, normalized_name: s.skill_name, category: 'technical' })));
    }
  } catch (err) {
    console.error('[JobController] Parse failed for job', jobId, err.message);
    await supabaseAdmin.from('jobs').update({ parsing_status: 'failed' }).eq('id', jobId);
  }
}

// GET /api/jobs
async function getJobs(req, res) {
  const userId = req.user.id;
  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .select('*')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ jobs: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch jobs.' });
  }
}

// GET /api/jobs/:id
async function getJob(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .select(`*, job_skills(*)`)
      .eq('id', id)
      .eq('profile_id', userId)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Job not found.' });
    res.json({ job: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch job.' });
  }
}

// PUT /api/jobs/:id
async function updateJob(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { title, company, location, description } = req.body;

  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .update({ title, company, location, description, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('profile_id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    if (description) parseJobAsync(id, description);
    res.json({ job: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update job.' });
  }
}

// DELETE /api/jobs/:id
async function deleteJob(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    await supabaseAdmin.from('jobs').delete().eq('id', id).eq('profile_id', userId);
    res.json({ message: 'Job deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete job.' });
  }
}

module.exports = { createJob, getJobs, getJob, updateJob, deleteJob };

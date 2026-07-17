const { supabaseAdmin } = require('../config/supabase');
const { parseResume } = require('../services/resumeParser');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// POST /api/resumes/upload
async function uploadResume(req, res) {
  const userId = req.user.id;
  if (!req.file) return res.status(400).json({ error: 'No file provided.' });

  const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
  if (!['pdf', 'docx'].includes(ext)) {
    return res.status(400).json({ error: 'Only PDF and DOCX files allowed.' });
  }

  const fileId = uuidv4();
  const storagePath = `resumes/${userId}/${fileId}.${ext}`;

  try {
    // Upload to Supabase Storage
    const { error: uploadError } = await supabaseAdmin.storage
      .from('resumes')
      .upload(storagePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) return res.status(500).json({ error: 'File upload failed: ' + uploadError.message });

    const { data: urlData } = supabaseAdmin.storage
      .from('resumes')
      .getPublicUrl(storagePath);

    // Get version count
    const { count } = await supabaseAdmin
      .from('resumes')
      .select('*', { count: 'exact', head: true })
      .eq('profile_id', userId);

    // Create resume record
    const { data: resumeRecord, error: dbError } = await supabaseAdmin
      .from('resumes')
      .insert({
        id: fileId,
        profile_id: userId,
        original_filename: req.file.sanitizedName || req.file.originalname,
        file_url: urlData.publicUrl,
        file_type: ext,
        file_size_bytes: req.file.size,
        version_number: (count || 0) + 1,
        extraction_status: 'processing',
      })
      .select()
      .single();

    if (dbError) return res.status(500).json({ error: 'Failed to save resume record.' });

    // Parse resume asynchronously
    parseAndUpdateResume(fileId, userId, req.file.buffer, ext);

    res.status(201).json({
      resume: resumeRecord,
      message: 'Resume uploaded. Extraction in progress...',
    });
  } catch (err) {
    console.error('[ResumeController] Upload error:', err.message);
    res.status(500).json({ error: 'Resume upload failed.' });
  }
}

// Background resume parsing — updates DB when complete
async function parseAndUpdateResume(resumeId, profileId, buffer, fileType) {
  try {
    const extractedData = await parseResume(buffer, fileType);

    // Update resume with extracted data
    await supabaseAdmin
      .from('resumes')
      .update({
        extracted_data: extractedData,
        extraction_status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', resumeId);

    // Insert resume skills
    if (extractedData.skills?.length) {
      const skillRows = extractedData.skills.map(skill => ({
        resume_id: resumeId,
        skill_name: skill,
        normalized_name: skill,
        category: 'technical',
        confidence: 0.95,
      }));
      try { await supabaseAdmin.from('resume_skills').insert(skillRows); } catch(_) {} // ignore duplicate skills
    }

    // Upsert to user_skills as resume-extracted
    if (extractedData.skills?.length) {
      const userSkillRows = extractedData.skills.map(skill => ({
        profile_id: profileId,
        skill_name: skill,
        source: 'resume-extracted',
        status: 'unverified',
      }));
      for (const row of userSkillRows) {
        await supabaseAdmin
          .from('user_skills')
          .upsert(row, { onConflict: 'profile_id,skill_name,source', ignoreDuplicates: true });
      }
    }

    // ====== AUTOMATIC PROFILE SYNC ======
    // Update main profile fields
    const profileUpdates = {};
    if (extractedData.summary) profileUpdates.professional_summary = extractedData.summary;
    if (extractedData.phone) profileUpdates.phone = extractedData.phone;
    if (extractedData.github_url) profileUpdates.github_url = extractedData.github_url;
    if (extractedData.linkedin_url) profileUpdates.linkedin_url = extractedData.linkedin_url;
    if (extractedData.portfolio_url) profileUpdates.portfolio_url = extractedData.portfolio_url;
    
    if (Object.keys(profileUpdates).length > 0) {
      profileUpdates.updated_at = new Date().toISOString();
      await supabaseAdmin.from('profiles').update(profileUpdates).eq('id', profileId);
    }

    // Sync Education
    if (extractedData.education?.length) {
      await supabaseAdmin.from('education').delete().eq('profile_id', profileId); // Clear old
      const eduRows = extractedData.education.map(e => ({
        profile_id: profileId,
        institution: e.institution,
        degree: e.degree,
        field_of_study: e.field,
        start_year: e.start_year || null,
        end_year: e.end_year || null,
        grade: e.grade,
      })).filter(e => e.institution);
      if (eduRows.length) await supabaseAdmin.from('education').insert(eduRows);
    }

    // Sync Experience
    if (extractedData.experience?.length) {
      await supabaseAdmin.from('work_experience').delete().eq('profile_id', profileId);
      const expRows = extractedData.experience.map(e => ({
        profile_id: profileId,
        company: e.company,
        role: e.role,
        location: e.location,
        is_current: !!e.is_current,
        description: e.description,
      })).filter(e => e.company && e.role);
      if (expRows.length) await supabaseAdmin.from('work_experience').insert(expRows);
    }

    // Sync Projects
    if (extractedData.projects?.length) {
      await supabaseAdmin.from('projects').delete().eq('profile_id', profileId);
      const projRows = extractedData.projects.map(p => ({
        profile_id: profileId,
        name: p.name,
        description: p.description,
        tech_stack: p.tech_stack || [],
        github_url: p.github_url,
        live_url: p.live_url,
      })).filter(p => p.name);
      if (projRows.length) await supabaseAdmin.from('projects').insert(projRows);
    }
    // ====================================

    // Log activity
    await supabaseAdmin.from('user_activity').insert({
      profile_id: profileId,
      activity_type: 'resume_parsed',
      title: 'Resume parsed successfully',
      description: `Extracted ${extractedData.skills?.length || 0} skills from resume`,
    });
  } catch (err) {
    console.error('[ResumeController] Parse failed for resume', resumeId, err.message);
    await supabaseAdmin
      .from('resumes')
      .update({ extraction_status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', resumeId);
  }
}

// GET /api/resumes
async function getResumes(req, res) {
  const userId = req.user.id;
  try {
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .select('*')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ resumes: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resumes.' });
  }
}

// GET /api/resumes/:id
async function getResume(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .select(`*, resume_skills(*)`)
      .eq('id', id)
      .eq('profile_id', userId)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Resume not found.' });
    res.json({ resume: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resume.' });
  }
}

// PUT /api/resumes/:id
async function updateResume(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { extracted_data } = req.body;

  if (!extracted_data) return res.status(400).json({ error: 'No data provided.' });

  try {
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .update({ extracted_data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('profile_id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ resume: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update resume.' });
  }
}

// DELETE /api/resumes/:id
async function deleteResume(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    const { data: resume } = await supabaseAdmin
      .from('resumes')
      .select('file_url, file_type, is_primary')
      .eq('id', id)
      .eq('profile_id', userId)
      .single();

    if (!resume) return res.status(404).json({ error: 'Resume not found.' });
    if (resume.is_primary) return res.status(400).json({ error: 'Cannot delete primary resume. Set another as primary first.' });

    await supabaseAdmin.from('resumes').delete().eq('id', id).eq('profile_id', userId);
    res.json({ message: 'Resume deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resume.' });
  }
}

// POST /api/resumes/:id/set-primary
async function setPrimary(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    // Unset all primaries for this user
    await supabaseAdmin.from('resumes').update({ is_primary: false }).eq('profile_id', userId);

    // Set selected as primary
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .update({ is_primary: true })
      .eq('id', id)
      .eq('profile_id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ resume: data, message: 'Resume set as primary.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to set primary resume.' });
  }
}

module.exports = { uploadResume, getResumes, getResume, updateResume, deleteResume, setPrimary };

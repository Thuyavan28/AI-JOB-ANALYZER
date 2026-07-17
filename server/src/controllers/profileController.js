const { supabaseAdmin } = require('../config/supabase');

// GET /api/profile
async function getProfile(req, res) {
  const userId = req.user.id;
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select(`*, education(*), work_experience(*), projects(*), certifications(*), user_skills(*)`)
      .eq('id', userId)
      .single();

    if (error) return res.status(404).json({ error: 'Profile not found.' });
    res.json({ profile: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
}

// PUT /api/profile
async function updateProfile(req, res) {
  const userId = req.user.id;
  const allowedFields = ['full_name','phone','location','current_job_role','target_role',
    'experience_level','professional_summary','github_url','linkedin_url','portfolio_url'];
  
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  updates.updated_at = new Date().toISOString();

  // Calculate profile completion
  const completionFields = ['full_name','phone','location','current_job_role','target_role',
    'professional_summary','github_url','linkedin_url'];
  const filledCount = completionFields.filter(f => updates[f] || req.body[f]).length;
  updates.profile_completion = Math.round((filledCount / completionFields.length) * 100);

  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    
    // Handle nested education, experience, projects, certifications
    if (req.body.education) await upsertProfileSection('education', userId, req.body.education);
    if (req.body.work_experience) await upsertProfileSection('work_experience', userId, req.body.work_experience);
    if (req.body.projects) await upsertProfileSection('projects', userId, req.body.projects);
    if (req.body.certifications) await upsertProfileSection('certifications', userId, req.body.certifications);

    res.json({ profile: data, message: 'Profile updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
}

async function upsertProfileSection(table, profileId, items) {
  if (!Array.isArray(items)) return;
  // Delete existing and re-insert
  await supabaseAdmin.from(table).delete().eq('profile_id', profileId);
  if (items.length > 0) {
    const rows = items.map(item => ({ ...item, profile_id: profileId, id: item.id || undefined }));
    await supabaseAdmin.from(table).insert(rows);
  }
}

// POST /api/profile/avatar
async function uploadAvatar(req, res) {
  const userId = req.user.id;
  if (!req.file) return res.status(400).json({ error: 'No image file provided.' });

  const ext = req.file.mimetype.split('/')[1] || 'jpg';
  const filename = `avatars/${userId}.${ext}`;

  try {
    const { error: uploadError } = await supabaseAdmin.storage
      .from('profile-images')
      .upload(filename, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true,
      });

    if (uploadError) return res.status(500).json({ error: 'Failed to upload avatar.' });

    const { data: urlData } = supabaseAdmin.storage
      .from('profile-images')
      .getPublicUrl(filename);

    await supabaseAdmin
      .from('profiles')
      .update({ avatar_url: urlData.publicUrl, updated_at: new Date().toISOString() })
      .eq('id', userId);

    res.json({ avatar_url: urlData.publicUrl });
  } catch (err) {
    res.status(500).json({ error: 'Avatar upload failed.' });
  }
}

// GET /api/profile/skills
async function getProfileSkills(req, res) {
  const userId = req.user.id;
  try {
    const { data, error } = await supabaseAdmin
      .from('user_skills')
      .select('*')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ skills: data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch skills.' });
  }
}

module.exports = { getProfile, updateProfile, uploadAvatar, getProfileSkills };

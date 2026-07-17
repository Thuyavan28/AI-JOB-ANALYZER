require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./src/config/env');
const { generalLimiter } = require('./src/middleware/rateLimiter');
const { authenticate } = require('./src/middleware/auth');
const { initNormalizer } = require('./src/services/skillNormalizer');

// Route imports
const profileRoutes = require('./src/routes/profile');
const resumeRoutes = require('./src/routes/resumes');
const jobRoutes = require('./src/routes/jobs');
const analysisRoutes = require('./src/routes/analyses');
const learningRoutes = require('./src/routes/learning');
const interviewRoutes = require('./src/routes/interviews');
const regenerationRoutes = require('./src/routes/regeneration');

const app = express();

// ============================================================
// Security Middleware
// ============================================================
app.use(helmet());
app.use(cors({
  origin: env.CLIENT_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ============================================================
// Body Parsing
// ============================================================
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ============================================================
// General Rate Limiting (all routes)
// ============================================================
app.use(generalLimiter);

// ============================================================
// Health Check (unauthenticated)
// ============================================================
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================================
// Protected API Routes (all require authentication)
// ============================================================
app.use('/api/profile', authenticate, profileRoutes);
app.use('/api/resumes', authenticate, resumeRoutes);
app.use('/api/jobs', authenticate, jobRoutes);
app.use('/api/analyses', authenticate, analysisRoutes);
app.use('/api/learning', authenticate, learningRoutes);
app.use('/api/interviews', authenticate, interviewRoutes);
app.use('/api/resume-regeneration', authenticate, regenerationRoutes);

// Notifications endpoint
app.get('/api/notifications', authenticate, async (req, res) => {
  const { supabaseAdmin } = require('./src/config/supabase');
  const userId = req.user.id;
  try {
    const { data } = await supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    res.json({ notifications: data || [] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

app.patch('/api/notifications/:id/read', authenticate, async (req, res) => {
  const { supabaseAdmin } = require('./src/config/supabase');
  const userId = req.user.id;
  await supabaseAdmin.from('notifications').update({ is_read: true }).eq('id', req.params.id).eq('profile_id', userId);
  res.json({ message: 'Marked as read.' });
});

// Activity log
app.get('/api/activity', authenticate, async (req, res) => {
  const { supabaseAdmin } = require('./src/config/supabase');
  const userId = req.user.id;
  try {
    const { data } = await supabaseAdmin
      .from('user_activity')
      .select('*')
      .eq('profile_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);
    res.json({ activity: data || [] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch activity.' });
  }
});

// Dashboard summary — comprehensive
app.get('/api/dashboard', authenticate, async (req, res) => {
  const { supabaseAdmin } = require('./src/config/supabase');
  const userId = req.user.id;
  try {
    // Base queries in parallel
    const [profileR, resumesR, analysesR, skillsR, notifR] = await Promise.all([
      supabaseAdmin.from('profiles').select('*').eq('id', userId).single(),
      supabaseAdmin.from('resumes').select('id, original_filename, is_primary, version_number, extraction_status, extracted_data, created_at').eq('profile_id', userId).order('created_at', { ascending: false }).limit(5),
      supabaseAdmin.from('analyses').select(`
        id, overall_score, score_label, status,
        technical_skills_score, experience_score, projects_score,
        semantic_compatibility_score, keywords_score, education_score, soft_skills_score,
        detected_resume_role, target_job_role, is_role_mismatch, raw_ai_response,
        created_at, jobs(title, company, location, description)
      `).eq('profile_id', userId).order('created_at', { ascending: false }).limit(10),
      supabaseAdmin.from('user_skills').select('status').eq('profile_id', userId),
      supabaseAdmin.from('notifications').select('id, title, message, is_read, created_at').eq('profile_id', userId).eq('is_read', false).limit(5),
    ]);

    const analyses = analysesR.data || [];
    const latestAnalysis = analyses.find(a => a.status === 'completed') || analyses[0] || null;

    // Fetch skill gaps + roadmap for latest analysis
    let skillGaps = [];
    let learningRoadmap = [];
    if (latestAnalysis) {
      const [gapsR, roadmapR] = await Promise.all([
        supabaseAdmin.from('analysis_skill_gaps')
          .select('skill_name, gap_type, confidence, semantic_explanation')
          .eq('analysis_id', latestAnalysis.id),
        supabaseAdmin.from('learning_plans')
          .select('id, skill_name, priority, difficulty, estimated_hours, reason, status, prerequisite_skills')
          .eq('analysis_id', latestAnalysis.id)
          .order('priority', { ascending: true }),
      ]);
      skillGaps     = gapsR.data || [];
      learningRoadmap = roadmapR.data || [];
    }

    const skills = skillsR.data || [];
    const verifiedCount        = skills.filter(s => s.status === 'verified').length;
    const learningCount        = skills.filter(s => s.status === 'learning').length;
    const pendingInterviewCount = skills.filter(s => s.status === 'interview-pending').length;

    // Derive gap categories
    const matched     = skillGaps.filter(g => g.gap_type === 'exact-match');
    const semantic    = skillGaps.filter(g => g.gap_type === 'semantically-matched');
    const missingMust = skillGaps.filter(g => g.gap_type === 'missing-mandatory');
    const missingNice = skillGaps.filter(g => g.gap_type === 'missing-preferred');
    const missingKw   = skillGaps.filter(g => g.gap_type === 'missing-keyword');

    // Job recommendations from AI response
    const aiResp              = latestAnalysis?.raw_ai_response || {};
    const jobRecommendations  = aiResp.recommendedAlternativeRoles || [];
    const resumeSuggestions   = aiResp.resumeSuggestions || [];
    const weakSections        = aiResp.weakResumeSections || [];

    // Build semantic hidden skills list (for Hidden Skills Detector)
    // Merge from DB + raw AI semantic matches
    const hiddenSkillsFromDB = semantic.map(g => ({
      resumeSkill: g.skill_name,
      jobSkill:    g.semantic_explanation?.split('→')[0]?.trim() || g.skill_name,
      explanation: g.semantic_explanation || `${g.skill_name} covers this requirement`,
      confidence:  g.confidence || 0.8,
    }));
    const hiddenSkillsFromAI = (aiResp.semanticMatches || []).map(m => ({
      resumeSkill: m.resumeSkill || m.resumeMatch || m.skill,
      jobSkill:    m.jobSkill || m.jobRequirement || m.jobSkill,
      explanation: m.explanation || m.reason || '',
      confidence:  m.confidence || 0.75,
    })).filter(m => m.resumeSkill && m.jobSkill);

    // Deduplicate by jobSkill
    const seenJobSkills  = new Set(hiddenSkillsFromDB.map(h => h.jobSkill));
    const hiddenSkills   = [
      ...hiddenSkillsFromDB,
      ...hiddenSkillsFromAI.filter(h => !seenJobSkills.has(h.jobSkill)),
    ];

    // Company readiness heuristic (no extra AI call needed)
    const baseScore = latestAnalysis?.overall_score || 0;
    const techScore = latestAnalysis?.technical_skills_score || 0;
    const expScore  = latestAnalysis?.experience_score || 0;
    const companyReadiness = [
      { company: 'Google',    logo: '🔵', tier: 'FAANG',    score: Math.max(0, Math.round(baseScore * 0.65 + techScore * 0.15 - 15)), note: 'Needs DS&A + system design' },
      { company: 'Amazon',    logo: '🟠', tier: 'FAANG',    score: Math.max(0, Math.round(baseScore * 0.70 + techScore * 0.10 - 10)), note: 'Leadership principles + scalability' },
      { company: 'Microsoft', logo: '🟦', tier: 'FAANG',    score: Math.max(0, Math.round(baseScore * 0.72 + techScore * 0.08 - 5)), note: 'Azure + .NET ecosystem bonus' },
      { company: 'Zoho',      logo: '🟡', tier: 'Product',  score: Math.max(0, Math.min(100, Math.round(baseScore * 0.90 + techScore * 0.08))), note: 'Strong full-stack + product focus' },
      { company: 'Freshworks',logo: '🟢', tier: 'Product',  score: Math.max(0, Math.min(100, Math.round(baseScore * 0.88 + techScore * 0.08))), note: 'React/Node strong match' },
      { company: 'TCS',       logo: '⚫', tier: 'Service',  score: Math.max(0, Math.min(100, Math.round(baseScore * 0.98 + expScore * 0.02))), note: 'Core programming + communication' },
      { company: 'Infosys',   logo: '🟣', tier: 'Service',  score: Math.max(0, Math.min(100, Math.round(baseScore * 0.96 + expScore * 0.03))), note: 'Java/Python preferred' },
      { company: 'Wipro',     logo: '🟤', tier: 'Service',  score: Math.max(0, Math.min(100, Math.round(baseScore * 0.95 + expScore * 0.03))), note: 'Any stack accepted' },
    ];

    res.json({
      profile: profileR.data,
      resumes: resumesR.data || [],
      latestAnalysis,
      recentAnalyses: analyses,
      skillStats: { total: skills.length, verified: verifiedCount, learning: learningCount, pendingInterview: pendingInterviewCount },
      unreadNotifications: notifR.data || [],
      // Skill gap data
      skillGaps: {
        matched:          matched.map(g => g.skill_name),
        semantic:         semantic.map(g => g.skill_name),
        missingMandatory: missingMust.map(g => g.skill_name),
        missingPreferred: missingNice.map(g => g.skill_name),
        missingKeywords:  missingKw.map(g => g.skill_name),
      },
      learningRoadmap,
      insights: { jobRecommendations, resumeSuggestions, weakSections },
      // New intelligence data
      hiddenSkills,
      companyReadiness,
    });
  } catch (err) {
    console.error('[Dashboard]', err.message);
    res.status(500).json({ error: 'Failed to fetch dashboard.' });
  }
});

// ============================================================
// 404 Handler
// ============================================================
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// ============================================================
// Global Error Handler
// ============================================================
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

// ============================================================
// Start Server
// ============================================================
const PORT = parseInt(env.PORT || '5000');

async function start() {
  // Initialize skill normalizer (loads DB aliases)
  await initNormalizer();

  app.listen(PORT, () => {
    console.log(`✅ SkillBridge AI Server running on http://localhost:${PORT}`);
    console.log(`   Environment: ${env.NODE_ENV}`);
  });
}

start().catch(err => {
  console.error('❌ Server failed to start:', err.message);
  process.exit(1);
});

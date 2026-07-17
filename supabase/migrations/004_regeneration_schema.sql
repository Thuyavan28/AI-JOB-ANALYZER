-- ============================================================
-- SkillBridge AI — Migration 004: Regeneration + Activity
-- ============================================================

-- ============================================================
-- RESUME REGENERATION ELIGIBILITY
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resume_regeneration_eligibility (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  is_eligible BOOLEAN DEFAULT FALSE,
  eligibility_reason TEXT,
  verified_skills TEXT[], -- skill names that qualify
  opportunity_used BOOLEAN DEFAULT FALSE,
  opportunity_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(profile_id, analysis_id)
);

-- ============================================================
-- RESUME REGENERATION HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resume_regeneration_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  analysis_id UUID NOT NULL REFERENCES public.analyses(id),
  original_resume_id UUID NOT NULL REFERENCES public.resumes(id),
  generated_resume_id UUID REFERENCES public.resumes(id),
  eligibility_id UUID NOT NULL REFERENCES public.resume_regeneration_eligibility(id),
  newly_added_skills TEXT[],
  added_keywords TEXT[],
  removed_sections TEXT[],
  reordered_sections TEXT[],
  ai_diff JSONB, -- {original: '...', improved: '...', changes:[]}
  status TEXT DEFAULT 'preview' CHECK (status IN ('preview','confirmed','generated','failed')),
  version_number INTEGER,
  reason_for_regeneration TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  confirmed_at TIMESTAMPTZ
);

-- ============================================================
-- USER ACTIVITY
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  -- e.g. 'resume_uploaded','analysis_completed','skill_verified','interview_passed','resume_generated'
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  -- e.g. 'skill_verified','interview_ready','regen_eligible','analysis_done'
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_regen_eligibility_profile_id ON public.resume_regeneration_eligibility(profile_id);
CREATE INDEX IF NOT EXISTS idx_regen_eligibility_analysis_id ON public.resume_regeneration_eligibility(analysis_id);
CREATE INDEX IF NOT EXISTS idx_regen_history_profile_id ON public.resume_regeneration_history(profile_id);
CREATE INDEX IF NOT EXISTS idx_activity_profile_id ON public.user_activity(profile_id);
CREATE INDEX IF NOT EXISTS idx_activity_created_at ON public.user_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_profile_id ON public.notifications(profile_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.resume_regeneration_eligibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_regeneration_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own eligibility" ON public.resume_regeneration_eligibility FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access eligibility" ON public.resume_regeneration_eligibility FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can read own regen history" ON public.resume_regeneration_history FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access regen_history" ON public.resume_regeneration_history FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can read own activity" ON public.user_activity FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access activity" ON public.user_activity FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can manage own notifications" ON public.notifications FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access notifications" ON public.notifications FOR ALL USING (auth.role() = 'service_role');

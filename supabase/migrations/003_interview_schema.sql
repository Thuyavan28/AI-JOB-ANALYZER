-- ============================================================
-- SkillBridge AI — Migration 003: Interview Schema
-- ============================================================

-- ============================================================
-- MOCK INTERVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.mock_interviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  learning_plan_id UUID NOT NULL REFERENCES public.learning_plans(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  target_job_role TEXT,
  status TEXT DEFAULT 'generated' CHECK (status IN ('generated','in-progress','submitted','evaluated','passed','failed')),
  total_questions INTEGER DEFAULT 0,
  answered_questions INTEGER DEFAULT 0,
  overall_score NUMERIC(5,2),
  passed BOOLEAN,
  attempt_number INTEGER DEFAULT 1,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  evaluated_at TIMESTAMPTZ,
  cooldown_until TIMESTAMPTZ, -- next attempt allowed after
  ai_feedback JSONB, -- strengths, weaknesses, recommendation
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INTERVIEW QUESTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.interview_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  interview_id UUID NOT NULL REFERENCES public.mock_interviews(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('multiple-choice','short-answer','concept-explanation','debugging','scenario','project-based')),
  options JSONB, -- for MCQ: [{label:'A', text:'...'}]
  correct_answer TEXT, -- for MCQ
  max_score NUMERIC(5,2) DEFAULT 10,
  difficulty TEXT CHECK (difficulty IN ('easy','medium','hard')),
  concept_being_tested TEXT,
  is_mandatory_practical BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INTERVIEW ATTEMPTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.interview_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  interview_id UUID NOT NULL REFERENCES public.mock_interviews(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL,
  status TEXT DEFAULT 'in-progress' CHECK (status IN ('in-progress','submitted','evaluated')),
  total_score NUMERIC(5,2),
  passed BOOLEAN,
  started_at TIMESTAMPTZ DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  evaluated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INTERVIEW ANSWERS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.interview_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  interview_id UUID NOT NULL REFERENCES public.mock_interviews(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL REFERENCES public.interview_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.interview_questions(id),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  answer_text TEXT,
  selected_option TEXT, -- for MCQ
  score NUMERIC(5,2),
  max_score NUMERIC(5,2) DEFAULT 10,
  technical_correctness NUMERIC(5,2),
  concept_clarity NUMERIC(5,2),
  practical_understanding NUMERIC(5,2),
  relevance NUMERIC(5,2),
  completeness NUMERIC(5,2),
  communication_quality NUMERIC(5,2),
  correct_points TEXT,
  missing_points TEXT,
  improved_answer TEXT,
  ai_evaluation JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_interviews_profile_id ON public.mock_interviews(profile_id);
CREATE INDEX IF NOT EXISTS idx_interviews_status ON public.mock_interviews(status);
CREATE INDEX IF NOT EXISTS idx_interviews_skill_name ON public.mock_interviews(skill_name);
CREATE INDEX IF NOT EXISTS idx_interview_questions_interview_id ON public.interview_questions(interview_id);
CREATE INDEX IF NOT EXISTS idx_interview_answers_attempt_id ON public.interview_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_interview_attempts_profile_id ON public.interview_attempts(profile_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.mock_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own interviews" ON public.mock_interviews FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access interviews" ON public.mock_interviews FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can read own questions" ON public.interview_questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.mock_interviews mi WHERE mi.id = interview_id AND mi.profile_id = auth.uid())
);
CREATE POLICY "Service role full access questions" ON public.interview_questions FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can manage own attempts" ON public.interview_attempts FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access attempts" ON public.interview_attempts FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can manage own answers" ON public.interview_answers FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access answers" ON public.interview_answers FOR ALL USING (auth.role() = 'service_role');

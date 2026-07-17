-- ============================================================
-- SkillBridge AI — Migration 002: Learning Schema
-- ============================================================

-- ============================================================
-- ANALYSIS SKILL GAPS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.analysis_skill_gaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  normalized_name TEXT,
  gap_type TEXT NOT NULL CHECK (gap_type IN ('missing-mandatory','missing-preferred','missing-optional','semantically-matched','exact-match','transferable','missing-keyword','weak-section')),
  requirement_level TEXT CHECK (requirement_level IN ('mandatory','preferred','optional')),
  confidence NUMERIC(3,2) DEFAULT 1.00,
  semantic_explanation TEXT, -- e.g. "Spring Boot → supports Java backend development"
  status TEXT DEFAULT 'open' CHECK (status IN ('open','learning','verified','closed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- LEARNING RESOURCES (catalog)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  skill_name TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('documentation','course','video','practice','project','article')),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  provider TEXT,  -- 'freeCodeCamp','YouTube','official','MDN','Udemy'
  is_free BOOLEAN DEFAULT TRUE,
  difficulty TEXT CHECK (difficulty IN ('beginner','intermediate','advanced')),
  estimated_hours NUMERIC(6,2),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Seed some resource records
INSERT INTO public.learning_resources (skill_name, resource_type, title, url, provider, is_free, difficulty, estimated_hours) VALUES
  ('React', 'documentation', 'React Official Documentation', 'https://react.dev', 'React', TRUE, 'beginner', 10),
  ('React', 'course', 'freeCodeCamp React Course', 'https://www.freecodecamp.org/learn/front-end-development-libraries/', 'freeCodeCamp', TRUE, 'beginner', 20),
  ('React', 'video', 'React JS Full Course for Beginners', 'https://www.youtube.com/watch?v=SqcY0GlETPk', 'YouTube', TRUE, 'beginner', 8),
  ('Node.js', 'documentation', 'Node.js Official Documentation', 'https://nodejs.org/en/docs', 'Node.js', TRUE, 'beginner', 8),
  ('Node.js', 'course', 'The Odin Project - Node.js', 'https://www.theodinproject.com/paths/full-stack-javascript/courses/nodejs', 'The Odin Project', TRUE, 'intermediate', 40),
  ('Node.js', 'video', 'Node.js Full Course', 'https://www.youtube.com/watch?v=ENrzD9HAZK4', 'YouTube', TRUE, 'beginner', 6),
  ('TypeScript', 'documentation', 'TypeScript Official Handbook', 'https://www.typescriptlang.org/docs/', 'TypeScript', TRUE, 'beginner', 8),
  ('TypeScript', 'course', 'TypeScript Course for Beginners', 'https://www.youtube.com/watch?v=BwuLxPH8IDs', 'YouTube', TRUE, 'beginner', 6),
  ('Next.js', 'documentation', 'Next.js Official Documentation', 'https://nextjs.org/docs', 'Vercel', TRUE, 'intermediate', 10),
  ('Next.js', 'course', 'Next.js Learn - Official Tutorial', 'https://nextjs.org/learn', 'Vercel', TRUE, 'intermediate', 12),
  ('Python', 'documentation', 'Python Official Documentation', 'https://docs.python.org/3/', 'Python', TRUE, 'beginner', 10),
  ('Python', 'course', 'freeCodeCamp Python Course', 'https://www.freecodecamp.org/learn/scientific-computing-with-python/', 'freeCodeCamp', TRUE, 'beginner', 25),
  ('SQL', 'course', 'SQLZoo Interactive SQL Tutorial', 'https://sqlzoo.net', 'SQLZoo', TRUE, 'beginner', 10),
  ('PostgreSQL', 'documentation', 'PostgreSQL Official Documentation', 'https://www.postgresql.org/docs/', 'PostgreSQL', TRUE, 'intermediate', 12),
  ('Docker', 'documentation', 'Docker Official Documentation', 'https://docs.docker.com', 'Docker', TRUE, 'intermediate', 8),
  ('Git', 'course', 'Pro Git Book (Free)', 'https://git-scm.com/book', 'Git', TRUE, 'beginner', 8),
  ('GitHub', 'documentation', 'GitHub Docs', 'https://docs.github.com', 'GitHub', TRUE, 'beginner', 4),
  ('Tailwind CSS', 'documentation', 'Tailwind CSS Docs', 'https://tailwindcss.com/docs', 'Tailwind Labs', TRUE, 'beginner', 6),
  ('Express.js', 'documentation', 'Express.js Official Guide', 'https://expressjs.com/en/guide/routing.html', 'Express.js', TRUE, 'beginner', 8),
  ('MongoDB', 'documentation', 'MongoDB University (Free Courses)', 'https://learn.mongodb.com', 'MongoDB', TRUE, 'beginner', 15),
  ('AWS', 'course', 'AWS Free Training & Certification', 'https://aws.amazon.com/training/digital/', 'AWS', TRUE, 'intermediate', 20),
  ('Java', 'course', 'freeCodeCamp Java Programming', 'https://www.youtube.com/watch?v=A74TOX803D0', 'YouTube', TRUE, 'beginner', 8)
ON CONFLICT DO NOTHING;

-- ============================================================
-- LEARNING PLANS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  skill_gap_id UUID NOT NULL REFERENCES public.analysis_skill_gaps(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical','high','medium','low')),
  difficulty TEXT CHECK (difficulty IN ('beginner','intermediate','advanced')),
  estimated_hours NUMERIC(6,2),
  reason TEXT,
  prerequisite_skills TEXT[],
  status TEXT DEFAULT 'not-started' CHECK (status IN ('not-started','in-progress','ready-for-interview','completed','verified')),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- LEARNING PROGRESS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learning_plan_id UUID NOT NULL REFERENCES public.learning_plans(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id UUID REFERENCES public.learning_resources(id),
  resource_title TEXT,
  resource_type TEXT,
  is_completed BOOLEAN DEFAULT FALSE,
  notes TEXT,
  completion_percentage NUMERIC(5,2) DEFAULT 0,
  github_project_url TEXT,
  evidence_url TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_skill_gaps_analysis_id ON public.analysis_skill_gaps(analysis_id);
CREATE INDEX IF NOT EXISTS idx_skill_gaps_profile_id ON public.analysis_skill_gaps(profile_id);
CREATE INDEX IF NOT EXISTS idx_skill_gaps_status ON public.analysis_skill_gaps(status);
CREATE INDEX IF NOT EXISTS idx_learning_plans_profile_id ON public.learning_plans(profile_id);
CREATE INDEX IF NOT EXISTS idx_learning_plans_status ON public.learning_plans(status);
CREATE INDEX IF NOT EXISTS idx_learning_progress_plan_id ON public.learning_progress(learning_plan_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.analysis_skill_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own skill gaps" ON public.analysis_skill_gaps FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access skill_gaps" ON public.analysis_skill_gaps FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Anyone can read learning resources" ON public.learning_resources FOR SELECT USING (TRUE);
CREATE POLICY "Service role full access learning_resources" ON public.learning_resources FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can manage own learning plans" ON public.learning_plans FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access learning_plans" ON public.learning_plans FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can manage own learning progress" ON public.learning_progress FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access learning_progress" ON public.learning_progress FOR ALL USING (auth.role() = 'service_role');

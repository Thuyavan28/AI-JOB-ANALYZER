-- ============================================================
-- SkillBridge AI — Supabase SQL Migration 001: Core Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT,
  location TEXT,
  current_job_role TEXT,
  target_role TEXT,
  experience_level TEXT CHECK (experience_level IN ('student','fresher','junior','mid-level','senior','career-switcher')),
  professional_summary TEXT,
  avatar_url TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,
  profile_completion INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- EDUCATION
-- ============================================================
CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  degree TEXT,
  field_of_study TEXT,
  start_year INTEGER,
  end_year INTEGER,
  grade TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- WORK EXPERIENCE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.work_experience (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  location TEXT,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN DEFAULT FALSE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PROJECTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  tech_stack TEXT[],
  github_url TEXT,
  live_url TEXT,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- CERTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.certifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  issuer TEXT,
  issue_date DATE,
  expiry_date DATE,
  credential_id TEXT,
  credential_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- SKILLS (Master skill catalog)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  category TEXT, -- 'language','framework','tool','database','cloud','soft-skill','domain'
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- SKILL ALIASES (normalization map)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.skill_aliases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  alias TEXT UNIQUE NOT NULL,
  canonical_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Seed common aliases
INSERT INTO public.skill_aliases (alias, canonical_name) VALUES
  ('React.js', 'React'),
  ('ReactJS', 'React'),
  ('react.js', 'React'),
  ('NodeJS', 'Node.js'),
  ('node.js', 'Node.js'),
  ('nodejs', 'Node.js'),
  ('Postgres', 'PostgreSQL'),
  ('postgres', 'PostgreSQL'),
  ('PostgresQL', 'PostgreSQL'),
  ('JS', 'JavaScript'),
  ('javascript', 'JavaScript'),
  ('TS', 'TypeScript'),
  ('typescript', 'TypeScript'),
  ('Amazon Web Services', 'AWS'),
  ('amazon web services', 'AWS'),
  ('Figma Design', 'Figma'),
  ('figma design', 'Figma'),
  ('Spring Boot', 'Spring Boot'),
  ('spring-boot', 'Spring Boot'),
  ('Next.js', 'Next.js'),
  ('nextjs', 'Next.js'),
  ('NextJS', 'Next.js'),
  ('Vue.js', 'Vue'),
  ('VueJS', 'Vue'),
  ('vuejs', 'Vue'),
  ('Angular JS', 'Angular'),
  ('AngularJS', 'Angular'),
  ('Mongo', 'MongoDB'),
  ('mongo', 'MongoDB'),
  ('Express', 'Express.js'),
  ('expressjs', 'Express.js'),
  ('ExpressJS', 'Express.js'),
  ('Tailwind', 'Tailwind CSS'),
  ('tailwindcss', 'Tailwind CSS'),
  ('GCP', 'Google Cloud'),
  ('Google Cloud Platform', 'Google Cloud'),
  ('Azure Cloud', 'Microsoft Azure'),
  ('MS Azure', 'Microsoft Azure'),
  ('Docker Container', 'Docker'),
  ('Kubernetes K8s', 'Kubernetes'),
  ('k8s', 'Kubernetes'),
  ('GraphQL API', 'GraphQL'),
  ('REST API', 'REST APIs'),
  ('RESTful API', 'REST APIs'),
  ('CI/CD', 'CI/CD Pipelines'),
  ('Python3', 'Python'),
  ('py', 'Python'),
  ('CPP', 'C++'),
  ('golang', 'Go'),
  ('Golang', 'Go')
ON CONFLICT (alias) DO NOTHING;

-- ============================================================
-- SKILL RELATIONSHIPS (family + confidence)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.skill_relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  skill_name TEXT NOT NULL,
  related_skill TEXT NOT NULL,
  relationship_type TEXT NOT NULL, -- 'framework-of','variant-of','extends','requires','related'
  confidence NUMERIC(3,2) DEFAULT 0.80, -- 0.00 to 1.00
  description TEXT,
  UNIQUE(skill_name, related_skill)
);

-- Seed key relationships
INSERT INTO public.skill_relationships (skill_name, related_skill, relationship_type, confidence, description) VALUES
  ('Spring Boot', 'Java', 'framework-of', 0.95, 'Spring Boot is a Java backend framework'),
  ('Spring Boot', 'Backend development', 'related', 0.90, 'Spring Boot enables REST API and backend development'),
  ('Express.js', 'Node.js', 'framework-of', 0.95, 'Express.js is built on Node.js'),
  ('Next.js', 'React', 'extends', 0.95, 'Next.js is a React-based framework for SSR'),
  ('Nuxt.js', 'Vue', 'extends', 0.90, 'Nuxt.js extends Vue for SSR'),
  ('Django', 'Python', 'framework-of', 0.95, 'Django is a Python backend framework'),
  ('Flask', 'Python', 'framework-of', 0.90, 'Flask is a Python micro-framework'),
  ('Tailwind CSS', 'CSS', 'extends', 0.85, 'Tailwind CSS is a utility-first CSS framework'),
  ('React', 'JavaScript', 'framework-of', 0.95, 'React is a JavaScript UI library'),
  ('Vue', 'JavaScript', 'framework-of', 0.95, 'Vue is a JavaScript framework'),
  ('Angular', 'TypeScript', 'framework-of', 0.90, 'Angular is primarily TypeScript-based'),
  ('TypeScript', 'JavaScript', 'extends', 0.95, 'TypeScript is a typed superset of JavaScript'),
  ('Hibernate', 'Java', 'related', 0.90, 'Hibernate is a Java ORM framework'),
  ('Maven', 'Java', 'related', 0.85, 'Maven is a Java build tool'),
  ('Gradle', 'Java', 'related', 0.85, 'Gradle is a Java/Kotlin build tool'),
  ('Laravel', 'PHP', 'framework-of', 0.95, 'Laravel is a PHP web framework'),
  ('Ruby on Rails', 'Ruby', 'framework-of', 0.95, 'Rails is a Ruby web framework'),
  ('Pandas', 'Python', 'related', 0.90, 'Pandas is a Python data analysis library'),
  ('NumPy', 'Python', 'related', 0.85, 'NumPy is a Python numerical library'),
  ('TensorFlow', 'Python', 'related', 0.85, 'TensorFlow primarily uses Python'),
  ('PyTorch', 'Python', 'related', 0.85, 'PyTorch is a Python deep-learning framework'),
  ('Mongoose', 'Node.js', 'related', 0.85, 'Mongoose is a Node.js MongoDB ODM'),
  ('Sequelize', 'Node.js', 'related', 0.85, 'Sequelize is a Node.js ORM'),
  ('Prisma', 'Node.js', 'related', 0.90, 'Prisma is a Node.js/TypeScript ORM'),
  ('REST APIs', 'Backend development', 'related', 0.85, 'REST APIs are core backend skill'),
  ('GraphQL', 'API development', 'related', 0.85, 'GraphQL is an API query language')
ON CONFLICT (skill_name, related_skill) DO NOTHING;

-- ============================================================
-- USER SKILLS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('self-declared','resume-extracted','ai-inferred','mock-interview-verified')),
  status TEXT NOT NULL DEFAULT 'unverified' CHECK (status IN ('unverified','learning','interview-pending','verified','failed','expired')),
  proficiency TEXT CHECK (proficiency IN ('beginner','intermediate','advanced','expert')),
  verified_at TIMESTAMPTZ,
  verification_score NUMERIC(5,2),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(profile_id, skill_name, source)
);

-- ============================================================
-- RESUMES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf','docx')),
  file_size_bytes INTEGER,
  is_primary BOOLEAN DEFAULT FALSE,
  is_generated BOOLEAN DEFAULT FALSE,
  version_number INTEGER DEFAULT 1,
  extracted_data JSONB,
  extraction_status TEXT DEFAULT 'pending' CHECK (extraction_status IN ('pending','processing','completed','failed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- RESUME SKILLS (extracted from resume)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resume_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  normalized_name TEXT,
  category TEXT,
  confidence NUMERIC(3,2),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- JOBS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  description TEXT NOT NULL,
  parsed_data JSONB,
  parsing_status TEXT DEFAULT 'pending' CHECK (parsing_status IN ('pending','processing','completed','failed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- JOB SKILLS (extracted from JD)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.job_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  normalized_name TEXT,
  requirement_level TEXT NOT NULL DEFAULT 'mandatory' CHECK (requirement_level IN ('mandatory','preferred','optional')),
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- ANALYSES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID NOT NULL REFERENCES public.resumes(id),
  job_id UUID NOT NULL REFERENCES public.jobs(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','failed')),
  overall_score NUMERIC(5,2),
  technical_skills_score NUMERIC(5,2),
  experience_score NUMERIC(5,2),
  projects_score NUMERIC(5,2),
  semantic_compatibility_score NUMERIC(5,2),
  keywords_score NUMERIC(5,2),
  education_score NUMERIC(5,2),
  soft_skills_score NUMERIC(5,2),
  detected_resume_role TEXT,
  target_job_role TEXT,
  role_compatibility NUMERIC(5,2),
  is_role_mismatch BOOLEAN DEFAULT FALSE,
  score_label TEXT, -- 'excellent','good','moderate','low','mismatch'
  raw_ai_response JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_resumes_profile_id ON public.resumes(profile_id);
CREATE INDEX IF NOT EXISTS idx_resumes_is_primary ON public.resumes(is_primary);
CREATE INDEX IF NOT EXISTS idx_jobs_profile_id ON public.jobs(profile_id);
CREATE INDEX IF NOT EXISTS idx_analyses_profile_id ON public.analyses(profile_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_profile_id ON public.user_skills(profile_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_status ON public.user_skills(status);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

-- Profiles RLS
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Service role full access profiles" ON public.profiles FOR ALL USING (auth.role() = 'service_role');

-- Education RLS
CREATE POLICY "Users can manage own education" ON public.education FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access education" ON public.education FOR ALL USING (auth.role() = 'service_role');

-- Work Experience RLS
CREATE POLICY "Users can manage own work experience" ON public.work_experience FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access work_experience" ON public.work_experience FOR ALL USING (auth.role() = 'service_role');

-- Projects RLS
CREATE POLICY "Users can manage own projects" ON public.projects FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access projects" ON public.projects FOR ALL USING (auth.role() = 'service_role');

-- Certifications RLS
CREATE POLICY "Users can manage own certs" ON public.certifications FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access certs" ON public.certifications FOR ALL USING (auth.role() = 'service_role');

-- User Skills RLS
CREATE POLICY "Users can read own skills" ON public.user_skills FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access user_skills" ON public.user_skills FOR ALL USING (auth.role() = 'service_role');

-- Resumes RLS
CREATE POLICY "Users can manage own resumes" ON public.resumes FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access resumes" ON public.resumes FOR ALL USING (auth.role() = 'service_role');

-- Resume Skills RLS
CREATE POLICY "Users can read own resume skills" ON public.resume_skills FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.resumes r WHERE r.id = resume_id AND r.profile_id = auth.uid())
);
CREATE POLICY "Service role full access resume_skills" ON public.resume_skills FOR ALL USING (auth.role() = 'service_role');

-- Jobs RLS
CREATE POLICY "Users can manage own jobs" ON public.jobs FOR ALL USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access jobs" ON public.jobs FOR ALL USING (auth.role() = 'service_role');

-- Job Skills RLS
CREATE POLICY "Users can read own job skills" ON public.job_skills FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.profile_id = auth.uid())
);
CREATE POLICY "Service role full access job_skills" ON public.job_skills FOR ALL USING (auth.role() = 'service_role');

-- Analyses RLS
CREATE POLICY "Users can read own analyses" ON public.analyses FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Service role full access analyses" ON public.analyses FOR ALL USING (auth.role() = 'service_role');

-- ============================================================
-- AUTO-CREATE PROFILE ON USER SIGNUP
-- This trigger fires whenever a new user is created in auth.users
-- It automatically inserts a matching row in public.profiles
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, current_job_role, target_role, experience_level)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'current_job_role', ''),
    COALESCE(NEW.raw_user_meta_data->>'target_role', ''),
    COALESCE(NEW.raw_user_meta_data->>'experience_level', 'fresher')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Drop if already exists, then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

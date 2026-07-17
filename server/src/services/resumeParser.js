const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { callGeminiJSON } = require('./geminiManager');
const { normalizeSkills } = require('./skillNormalizer');
const { z } = require('zod');

// Zod schema for validating AI resume extraction output
const resumeSchema = z.object({
  name: z.string().optional().default(''),
  email: z.string().optional().default(''),
  phone: z.string().optional().default(''),
  location: z.string().optional().default(''),
  summary: z.string().optional().default(''),
  github_url: z.string().optional().default(''),
  linkedin_url: z.string().optional().default(''),
  portfolio_url: z.string().optional().default(''),
  education: z.array(z.object({
    institution: z.string().optional().default(''),
    degree: z.string().optional().default(''),
    field: z.string().optional().default(''),
    start_year: z.number().optional().nullable(),
    end_year: z.number().optional().nullable(),
    grade: z.string().optional().default(''),
  })).default([]),
  experience: z.array(z.object({
    company: z.string().optional().default(''),
    role: z.string().optional().default(''),
    location: z.string().optional().default(''),
    start_date: z.string().optional().default(''),
    end_date: z.string().optional().default(''),
    is_current: z.boolean().optional().default(false),
    description: z.string().optional().default(''),
  })).default([]),
  skills: z.array(z.string()).default([]),
  soft_skills: z.array(z.string()).default([]),
  projects: z.array(z.object({
    name: z.string().optional().default(''),
    description: z.string().optional().default(''),
    tech_stack: z.array(z.string()).default([]),
    github_url: z.string().optional().default(''),
    live_url: z.string().optional().default(''),
  })).default([]),
  certifications: z.array(z.object({
    name: z.string().optional().default(''),
    issuer: z.string().optional().default(''),
    date: z.string().optional().default(''),
  })).default([]),
  achievements: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
});

/**
 * Extract raw text from a resume buffer.
 */
async function extractText(buffer, fileType) {
  if (fileType === 'pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  } else if (fileType === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  throw new Error('Unsupported file type: ' + fileType);
}

/**
 * Regex-based fallback parser — no AI required.
 * Extracts key fields using pattern matching on raw resume text.
 */
function parseResumeWithRegex(rawText) {
  const text = rawText || '';

  // Email
  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  const email = emailMatch ? emailMatch[0] : '';

  // Phone
  const phoneMatch = text.match(/(\+?\d[\d\s\-().]{7,}\d)/);
  const phone = phoneMatch ? phoneMatch[0].trim() : '';

  // GitHub
  const githubMatch = text.match(/github\.com\/[\w-]+/i);
  const github_url = githubMatch ? 'https://' + githubMatch[0] : '';

  // LinkedIn
  const linkedinMatch = text.match(/linkedin\.com\/in\/[\w-]+/i);
  const linkedin_url = linkedinMatch ? 'https://' + linkedinMatch[0] : '';

  // Portfolio / website
  const portfolioMatch = text.match(/https?:\/\/(?!github|linkedin)[\w.-]+\.\w{2,}/i);
  const portfolio_url = portfolioMatch ? portfolioMatch[0] : '';

  // Name — try first non-empty line
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const name = lines[0] && lines[0].length < 60 ? lines[0] : '';

  // Skills extraction — look for known tech keywords in the full text
  const TECH_KEYWORDS = [
    'JavaScript','TypeScript','Python','Java','C++','C#','Go','Rust','Ruby','PHP','Swift','Kotlin',
    'React','Vue','Angular','Next.js','Nuxt.js','Svelte','HTML','CSS','Tailwind CSS','Bootstrap',
    'Node.js','Express.js','Django','Flask','Spring Boot','Laravel','FastAPI','Rails',
    'MySQL','PostgreSQL','MongoDB','Redis','SQLite','Oracle','Cassandra','Firebase','Supabase',
    'AWS','Azure','Google Cloud','Docker','Kubernetes','Terraform','CI/CD','GitHub Actions','Jenkins',
    'Git','Linux','REST APIs','GraphQL','gRPC','WebSocket','Microservices',
    'React Native','Flutter','Android','iOS','Expo',
    'TensorFlow','PyTorch','Pandas','NumPy','Scikit-learn','Keras','OpenCV',
    'Figma','Adobe XD','Photoshop','Canva',
    'Agile','Scrum','Jira','Confluence','Notion',
  ];

  const textLower = text.toLowerCase();
  const skills = TECH_KEYWORDS.filter(kw =>
    textLower.includes(kw.toLowerCase())
  );

  // Soft skills
  const SOFT_KEYWORDS = [
    'leadership','communication','teamwork','problem solving','critical thinking',
    'time management','adaptability','creativity','collaboration','attention to detail',
  ];
  const soft_skills = SOFT_KEYWORDS.filter(kw => textLower.includes(kw));

  return {
    name,
    email,
    phone,
    location: '',
    summary: '',
    github_url,
    linkedin_url,
    portfolio_url,
    education: [],
    experience: [],
    skills,
    soft_skills,
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
    _raw_text: text.slice(0, 6000), // store raw text for AI analysis fallback
    _parsed_by: 'regex-fallback',
  };
}

/**
 * Parse a resume file — tries Gemini AI first, falls back to regex extraction.
 */
async function parseResume(buffer, fileType) {
  const rawText = await extractText(buffer, fileType);

  // Try AI-powered extraction first
  try {
    const prompt = `You are an expert resume parser. Extract all information from the following resume text and return it as valid JSON matching the exact schema below. Do not invent information not present in the resume. If a field is not found, use an empty string or empty array.

RESUME TEXT:
${rawText.slice(0, 8000)}

Return ONLY valid JSON with this structure:
{
  "name": "string",
  "email": "string",
  "phone": "string",
  "location": "string",
  "summary": "string",
  "github_url": "string",
  "linkedin_url": "string",
  "portfolio_url": "string",
  "education": [{ "institution": "string", "degree": "string", "field": "string", "start_year": number|null, "end_year": number|null, "grade": "string" }],
  "experience": [{ "company": "string", "role": "string", "location": "string", "start_date": "string", "end_date": "string", "is_current": boolean, "description": "string" }],
  "skills": ["array of technical skill names"],
  "soft_skills": ["array of soft skill names"],
  "projects": [{ "name": "string", "description": "string", "tech_stack": ["string"], "github_url": "string", "live_url": "string" }],
  "certifications": [{ "name": "string", "issuer": "string", "date": "string" }],
  "achievements": ["string"],
  "languages": ["string"]
}`;

    const raw = await callGeminiJSON(prompt);
    const validated = resumeSchema.parse(raw);
    validated.skills = normalizeSkills(validated.skills);
    if (validated.projects) {
      validated.projects = validated.projects.map(p => ({
        ...p,
        tech_stack: normalizeSkills(p.tech_stack),
      }));
    }
    validated._raw_text = rawText.slice(0, 6000);
    validated._parsed_by = 'gemini-ai';
    console.log('[ResumeParser] AI extraction successful — extracted', validated.skills.length, 'skills');
    return validated;
  } catch (geminiErr) {
    // Gemini failed (rate limit, quota, etc.) — fall back to regex
    console.warn('[ResumeParser] Gemini extraction failed, using regex fallback:', geminiErr.message.slice(0, 100));
    const fallback = parseResumeWithRegex(rawText);
    fallback.skills = normalizeSkills(fallback.skills);
    console.log('[ResumeParser] Regex fallback extracted', fallback.skills.length, 'skills');
    return fallback;
  }
}

module.exports = { parseResume, extractText, parseResumeWithRegex };

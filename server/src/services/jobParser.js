const { callGeminiJSON } = require('./geminiManager');
const { normalizeSkills } = require('./skillNormalizer');
const { z } = require('zod');

// Zod schema for job description parsing output
const jobSchema = z.object({
  required_role: z.string().default(''),
  seniority_level: z.string().default(''),
  technical_skills: z.object({
    mandatory: z.array(z.string()).default([]),
    preferred: z.array(z.string()).default([]),
    optional: z.array(z.string()).default([]),
  }).default({}),
  soft_skills: z.array(z.string()).default([]),
  tools: z.array(z.string()).default([]),
  frameworks: z.array(z.string()).default([]),
  programming_languages: z.array(z.string()).default([]),
  databases: z.array(z.string()).default([]),
  cloud_platforms: z.array(z.string()).default([]),
  qualifications: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  required_experience_years: z.number().nullable().default(null),
  domain_knowledge: z.array(z.string()).default([]),
  ats_keywords: z.array(z.string()).default([]),
  nice_to_have: z.array(z.string()).default([]),
});

/**
 * Parse a job description text using Gemini.
 * Classifies requirements as mandatory/preferred/optional.
 * @param {string} jobDescriptionText
 * @returns {Promise<Object>} Validated parsed job data
 */
async function parseJobDescription(jobDescriptionText) {
  const prompt = `You are an expert job description analyzer and ATS specialist. Analyze the following job description and extract all requirements. Classify each technical skill as "mandatory" (explicitly required), "preferred" (nice to have or preferred), or "optional" (bonus). Return ONLY valid JSON.

JOB DESCRIPTION:
${jobDescriptionText.slice(0, 6000)}

Return JSON with this exact structure:
{
  "required_role": "exact job title",
  "seniority_level": "junior|mid-level|senior|lead|manager",
  "technical_skills": {
    "mandatory": ["skills explicitly required"],
    "preferred": ["skills preferred or nice-to-have"],
    "optional": ["bonus skills"]
  },
  "soft_skills": ["communication", "teamwork", ...],
  "tools": ["tools explicitly mentioned"],
  "frameworks": ["frameworks mentioned"],
  "programming_languages": ["languages required"],
  "databases": ["database systems required"],
  "cloud_platforms": ["cloud platforms mentioned"],
  "qualifications": ["degree requirements or equivalent"],
  "certifications": ["certifications mentioned"],
  "responsibilities": ["key job responsibilities"],
  "required_experience_years": number or null,
  "domain_knowledge": ["domain areas e.g. fintech, healthcare"],
  "ats_keywords": ["important ATS-friendly phrases from the JD"],
  "nice_to_have": ["any additional nice-to-have items"]
}`;

  const raw = await callGeminiJSON(prompt);
  const validated = jobSchema.parse(raw);

  // Normalize all skill arrays
  validated.technical_skills.mandatory = normalizeSkills(validated.technical_skills.mandatory);
  validated.technical_skills.preferred = normalizeSkills(validated.technical_skills.preferred);
  validated.technical_skills.optional = normalizeSkills(validated.technical_skills.optional);
  validated.programming_languages = normalizeSkills(validated.programming_languages);
  validated.frameworks = normalizeSkills(validated.frameworks);
  validated.tools = normalizeSkills(validated.tools);
  validated.databases = normalizeSkills(validated.databases);
  validated.cloud_platforms = normalizeSkills(validated.cloud_platforms);

  return validated;
}

module.exports = { parseJobDescription };

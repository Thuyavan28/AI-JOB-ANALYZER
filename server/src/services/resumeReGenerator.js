const { callGeminiJSON } = require('./geminiManager');

/**
 * Generate an improved resume targeting a specific job.
 * Enforces strict rules: no invented experience, only verified skills added.
 */
async function generateImprovedResume({ originalResume, jobData, verifiedSkills, userConfirmedData }) {
  const prompt = `You are an expert resume writer and ATS specialist. Improve this resume to better target the job description.

STRICT RULES (MUST FOLLOW):
1. NEVER invent work experience, companies, education, certifications, or project results
2. ONLY add skills from the verified skills list provided
3. Add relevant keywords naturally into existing descriptions
4. Use strong action verbs (Developed, Built, Implemented, Led, Designed, Optimized)
5. Improve descriptions to be ATS-friendly
6. Reorder sections based on what's most relevant for this job
7. Add measurable results ONLY when the user has provided them
8. Mark any uncertain information as [PLACEHOLDER - please confirm before submitting]
9. Never fabricate statistics, percentages, or numbers not in the original

ORIGINAL RESUME DATA:
${JSON.stringify(originalResume, null, 2)}

TARGET JOB:
Role: ${jobData.required_role}
Key Requirements: ${[...(jobData.technical_skills?.mandatory || []), ...(jobData.ats_keywords || [])].slice(0, 20).join(', ')}

VERIFIED SKILLS TO ADD: ${(verifiedSkills || []).join(', ')}

USER ADDITIONAL CONTEXT: ${JSON.stringify(userConfirmedData || {})}

Return ONLY valid JSON:
{
  "improved_resume": {
    "name": "string",
    "email": "string",
    "phone": "string",
    "location": "string",
    "summary": "improved professional summary",
    "skills": ["updated skill list with verified skills added"],
    "experience": [{ "company": "string", "role": "string", "description": "improved description with action verbs and keywords" }],
    "projects": [{ "name": "string", "description": "improved description", "tech_stack": ["string"] }],
    "education": [{ "institution": "string", "degree": "string", "field": "string" }],
    "certifications": [{ "name": "string", "issuer": "string" }],
    "section_order": ["summary","skills","experience","projects","education","certifications"]
  },
  "diff": {
    "added_skills": ["skills added from verified list"],
    "added_keywords": ["ATS keywords added to descriptions"],
    "improved_sections": ["list of sections that were improved"],
    "reordered_sections": ["if section order changed, explain"],
    "placeholders": ["list of placeholders added that user must confirm"]
  },
  "improvements_summary": "Brief summary of what was improved"
}`;

  const raw = await callGeminiJSON(prompt, { temperature: 0.2, maxOutputTokens: 8192 });
  return raw;
}

/**
 * Generate a learning roadmap for missing skills.
 * Delegates to generateRoadmapParallel which uses keys 4 & 5 preferentially
 * and splits work across multiple keys for speed and reliability.
 */
async function generateLearningRoadmap({ missingSkills, resumeData, jobData, experienceLevel }) {
  const { generateRoadmapParallel } = require('./geminiManager');
  return generateRoadmapParallel({ missingSkills, resumeData, jobData, experienceLevel });
}

module.exports = { generateImprovedResume, generateLearningRoadmap };

const { callGeminiJSON } = require('./geminiManager');
const { normalizeSkill, getSkillRelationships } = require('./skillNormalizer');
const { z } = require('zod');

// Scoring weights (must sum to 1.0)
const WEIGHTS = {
  technicalSkills: 0.35,
  experience: 0.20,
  projects: 0.15,
  semanticCompatibility: 0.10,
  keywords: 0.10,
  education: 0.05,
  softSkills: 0.05,
};

// Score labels
function getScoreLabel(score) {
  if (score >= 85) return 'excellent';
  if (score >= 70) return 'good';
  if (score >= 50) return 'moderate';
  if (score >= 30) return 'low';
  return 'mismatch';
}

/**
 * Perform exact + alias skill matching.
 * Returns sets: exactMatched, missing
 */
function exactAndAliasMatch(resumeSkills, jobSkills) {
  const normalizedResume = new Set(resumeSkills.map(s => normalizeSkill(s).toLowerCase()));
  const matched = [];
  const missing = [];

  for (const skill of jobSkills) {
    const normalized = normalizeSkill(skill).toLowerCase();
    if (normalizedResume.has(normalized)) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }

  return { matched, missing };
}

/**
 * Check skill family/relationship matches.
 * E.g., resume has "Spring Boot" → satisfies "Java backend" requirement.
 */
function familyMatch(resumeSkills, missingJobSkills, relationships) {
  const normalizedResume = resumeSkills.map(s => normalizeSkill(s).toLowerCase());
  const semanticMatches = [];
  const stillMissing = [];

  for (const jobSkill of missingJobSkills) {
    const jobSkillLower = jobSkill.toLowerCase();
    let found = false;

    // Check if any resume skill has a relationship with this job skill
    for (const resumeSkill of normalizedResume) {
      const related = relationships[resumeSkill] || [];
      for (const rel of related) {
        if (rel.related_skill.toLowerCase() === jobSkillLower || 
            rel.skill_name.toLowerCase() === jobSkillLower) {
          semanticMatches.push({
            jobSkill,
            resumeSkill,
            confidence: rel.confidence,
            explanation: rel.description,
            relationshipType: rel.relationship_type,
          });
          found = true;
          break;
        }
      }
      if (found) break;
    }

    if (!found) stillMissing.push(jobSkill);
  }

  return { semanticMatches, stillMissing };
}

/**
 * Main analysis function.
 * Combines deterministic matching + Gemini semantic analysis.
 */
async function analyzeResumeVsJob(resumeData, jobData, userProfile) {
  const relationships = await getSkillRelationships();

  // Gather all resume skills (from all sections)
  const allResumeSkills = [
    ...(resumeData.skills || []),
    ...(resumeData.projects || []).flatMap(p => p.tech_stack || []),
  ];

  // All job skills (mandatory + preferred)
  const mandatoryJobSkills = jobData.technical_skills?.mandatory || [];
  const preferredJobSkills = jobData.technical_skills?.preferred || [];
  const allJobSkills = [...mandatoryJobSkills, ...preferredJobSkills];

  // Step 1: Exact + alias matching
  const { matched: exactMatched, missing: mandatoryMissing } = exactAndAliasMatch(allResumeSkills, mandatoryJobSkills);
  const { matched: prefMatched, missing: preferredMissing } = exactAndAliasMatch(allResumeSkills, preferredJobSkills);

  // Step 2: Family/semantic matching for still-missing skills
  const { semanticMatches: mandatorySemanticMatches, stillMissing: mandatoryStillMissing } =
    familyMatch(allResumeSkills, mandatoryMissing, relationships);
  const { semanticMatches: preferredSemanticMatches, stillMissing: preferredStillMissing } =
    familyMatch(allResumeSkills, preferredMissing, relationships);

  // Step 3: Technical Skills Score (35%)
  const totalMandatory = mandatoryJobSkills.length || 1;
  const mandatoryMatchCount = exactMatched.filter(s => mandatoryJobSkills.includes(s)).length;
  const mandatorySemanticCount = mandatorySemanticMatches.length;
  const technicalScore = Math.min(100,
    ((mandatoryMatchCount + mandatorySemanticCount * 0.7) / totalMandatory) * 100
  );

  // Step 4: ATS keyword coverage
  const atsKeywords = jobData.ats_keywords || [];
  const resumeText = JSON.stringify(resumeData).toLowerCase();
  const keywordsFound = atsKeywords.filter(kw => resumeText.includes(kw.toLowerCase()));
  const keywordsScore = atsKeywords.length > 0
    ? (keywordsFound.length / atsKeywords.length) * 100
    : 75; // default if no ATS keywords extracted

  // Step 5: ATS keywords missing from resume
  const missingKeywords = atsKeywords.filter(kw => !resumeText.includes(kw.toLowerCase()));

  // Step 6: Call Gemini for semantic/holistic analysis
  const geminiPrompt = `You are an expert ATS Resume Analyzer and Career Assistant.
Your task is to analyze a user's uploaded resume against a provided job description using semantic understanding, not just exact keyword matching, and generate a professional ATS analysis report.

------------------------
STEP 1 & 2 - Inputs Provided Below
------------------------

RESUME DATA:
${JSON.stringify({
  skills: resumeData.skills,
  soft_skills: resumeData.soft_skills,
  experience: resumeData.experience?.map(e => ({ role: e.role, company: e.company, description: e.description?.slice(0, 200) })),
  projects: resumeData.projects?.map(p => ({ name: p.name, tech_stack: p.tech_stack })),
  education: resumeData.education,
  summary: resumeData.summary,
}, null, 2)}

${resumeData._raw_text ? `FULL RESUME TEXT (use this for deeper analysis if structured data is limited):\n${resumeData._raw_text.slice(0, 3000)}` : ''}

JOB REQUIREMENTS:
${JSON.stringify({
  required_role: jobData.required_role,
  technical_skills: jobData.technical_skills,
  soft_skills: jobData.soft_skills,
  required_experience_years: jobData.required_experience_years,
  domain_knowledge: jobData.domain_knowledge,
}, null, 2)}

USER PROFILE:
Experience Level: ${userProfile?.experience_level || 'unknown'}
Current Role: ${userProfile?.current_job_role || 'unknown'}
Target Role: ${userProfile?.target_role || 'unknown'}

------------------------
STEP 3 - Semantic Matching
------------------------
Do NOT rely only on exact keyword matching. Understand equivalent technologies and synonyms (e.g. Spring Boot -> Java, ReactJS -> React, CI/CD -> GitHub Actions).
If two technologies are closely related, treat them as semantic matches whenever appropriate.

------------------------
STEP 4 & 5 - ATS Scoring
------------------------
Provide scores (0-100) for the following categories:
- experienceScore: Relevance of work experience (20%)
- projectsScore: Relevance of projects (15%)
- semanticCompatibilityScore: Overall semantic role/domain fit (10%)
- educationScore: Education & Certifications (5%)
- softSkillsScore: Soft Skills match (5%)

------------------------
STEP 8 - Evidence-Based Analysis
------------------------
Every score MUST include evidence. Explain why this score was given, which content matched, and what is missing. Never generate random percentages. Base every analysis solely on the extracted resume and job description.

------------------------
STEP 9 - Improvement Suggestions
------------------------
Suggest improvements for missing skills, ATS keywords, better project descriptions, etc.

------------------------
OUTPUT FORMAT (STRICT JSON)
------------------------
Return ONLY valid JSON:
{
  "detectedResumeRole": "string",
  "isRoleMismatch": boolean,
  "roleMismatchExplanation": "string",
  "recommendedAlternativeRoles": ["string"],
  "transitionDifficulty": "string",
  "transferableSkills": ["string"],
  "weakResumeSections": ["string"],
  "resumeSuggestions": ["string"],
  "experienceScore": number,
  "projectsScore": number,
  "semanticCompatibilityScore": number,
  "educationScore": number,
  "softSkillsScore": number,
  "evidence": ["string"]
}`;

  const geminiResult = await callGeminiJSON(geminiPrompt, { temperature: 0.1 });

  // Validate Gemini scores are in range
  const clamp = (v) => Math.max(0, Math.min(100, Number(v) || 50));
  const experienceScore = clamp(geminiResult.experienceScore);
  const projectsScore = clamp(geminiResult.projectsScore);
  const semanticCompatibilityScore = clamp(geminiResult.semanticCompatibilityScore);
  const educationScore = clamp(geminiResult.educationScore);
  const softSkillsScore = clamp(geminiResult.softSkillsScore);

  // Calculate overall weighted score
  const overallScore = Math.round(
    technicalScore * WEIGHTS.technicalSkills +
    experienceScore * WEIGHTS.experience +
    projectsScore * WEIGHTS.projects +
    semanticCompatibilityScore * WEIGHTS.semanticCompatibility +
    keywordsScore * WEIGHTS.keywords +
    educationScore * WEIGHTS.education +
    softSkillsScore * WEIGHTS.softSkills
  );

  // Role compatibility percentage
  const roleCompatibility = geminiResult.isRoleMismatch
    ? Math.min(40, overallScore) // cap mismatch at 40%
    : Math.max(overallScore, semanticCompatibilityScore * 0.5 + technicalScore * 0.5);

  // Identify transferable skills
  const transferableSkills = geminiResult.transferableSkills || [];

  return {
    overallScore,
    scoreLabel: getScoreLabel(overallScore),
    scores: {
      technicalSkills: Math.round(technicalScore),
      experience: Math.round(experienceScore),
      projects: Math.round(projectsScore),
      semanticCompatibility: Math.round(semanticCompatibilityScore),
      keywords: Math.round(keywordsScore),
      education: Math.round(educationScore),
      softSkills: Math.round(softSkillsScore),
    },
    detectedResumeRole: geminiResult.detectedResumeRole || '',
    targetJobRole: jobData.required_role || '',
    roleCompatibility: Math.round(roleCompatibility),
    isRoleMismatch: geminiResult.isRoleMismatch || false,
    roleMismatchExplanation: geminiResult.roleMismatchExplanation || '',
    recommendedAlternativeRoles: geminiResult.recommendedAlternativeRoles || [],
    transitionDifficulty: geminiResult.transitionDifficulty || 'medium',
    matchedSkills: [...exactMatched, ...prefMatched],
    semanticMatches: [...mandatorySemanticMatches, ...preferredSemanticMatches],
    missingMandatorySkills: mandatoryStillMissing,
    missingPreferredSkills: preferredStillMissing,
    transferableSkills,
    missingKeywords,
    weakResumeSections: geminiResult.weakResumeSections || [],
    resumeSuggestions: geminiResult.resumeSuggestions || [],
    evidence: geminiResult.evidence || [],
    weights: WEIGHTS,
  };
}

module.exports = { analyzeResumeVsJob };

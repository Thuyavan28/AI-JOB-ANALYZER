const { supabaseAdmin } = require('../config/supabase');

// ============================================================
// Skill Normalizer
// Deterministic alias mapping applied BEFORE any Gemini call.
// Built-in hardcoded aliases are merged with DB aliases at startup.
// ============================================================

// Built-in alias map (always available, even before DB loads)
const BUILTIN_ALIASES = {
  'react.js': 'React',
  'reactjs': 'React',
  'node.js': 'Node.js',
  'nodejs': 'Node.js',
  'postgres': 'PostgreSQL',
  'postgresql': 'PostgreSQL',
  'js': 'JavaScript',
  'javascript': 'JavaScript',
  'ts': 'TypeScript',
  'typescript': 'TypeScript',
  'amazon web services': 'AWS',
  'figma design': 'Figma',
  'spring-boot': 'Spring Boot',
  'next.js': 'Next.js',
  'nextjs': 'Next.js',
  'vue.js': 'Vue',
  'vuejs': 'Vue',
  'expressjs': 'Express.js',
  'express': 'Express.js',
  'mongodb': 'MongoDB',
  'mongo': 'MongoDB',
  'tailwind': 'Tailwind CSS',
  'tailwindcss': 'Tailwind CSS',
  'gcp': 'Google Cloud',
  'google cloud platform': 'Google Cloud',
  'ms azure': 'Microsoft Azure',
  'azure cloud': 'Microsoft Azure',
  'k8s': 'Kubernetes',
  'golang': 'Go',
  'python3': 'Python',
  'rest api': 'REST APIs',
  'restful api': 'REST APIs',
  'graphql api': 'GraphQL',
  'ci/cd': 'CI/CD Pipelines',
};

let aliasMap = { ...BUILTIN_ALIASES };
let initialized = false;

/**
 * Load additional aliases from the database.
 * Called once at server startup.
 */
async function initNormalizer() {
  try {
    const { data, error } = await supabaseAdmin
      .from('skill_aliases')
      .select('alias, canonical_name');

    if (error) throw error;

    for (const row of data || []) {
      aliasMap[row.alias.toLowerCase().trim()] = row.canonical_name;
    }

    initialized = true;
    console.log(`[SkillNormalizer] Loaded ${Object.keys(aliasMap).length} alias mappings.`);
  } catch (err) {
    console.warn('[SkillNormalizer] Could not load DB aliases, using built-ins only:', err.message);
    initialized = true;
  }
}

/**
 * Normalize a single skill name to its canonical form.
 * @param {string} skill - Raw skill string
 * @returns {string} - Canonical skill name
 */
function normalizeSkill(skill) {
  if (!skill || typeof skill !== 'string') return skill;
  const key = skill.toLowerCase().trim();
  return aliasMap[key] || skill.trim();
}

/**
 * Normalize an array of skill names.
 * @param {string[]} skills
 * @returns {string[]}
 */
function normalizeSkills(skills) {
  if (!Array.isArray(skills)) return [];
  return [...new Set(skills.map(normalizeSkill))];
}

/**
 * Get all skill relationships from the database.
 * Returns a map: skillName → [{ related_skill, relationship_type, confidence, description }]
 */
async function getSkillRelationships() {
  const { data, error } = await supabaseAdmin
    .from('skill_relationships')
    .select('skill_name, related_skill, relationship_type, confidence, description');

  if (error) throw error;

  const map = {};
  for (const row of data || []) {
    const key = row.skill_name.toLowerCase();
    if (!map[key]) map[key] = [];
    map[key].push(row);
  }
  return map;
}

module.exports = { initNormalizer, normalizeSkill, normalizeSkills, getSkillRelationships };

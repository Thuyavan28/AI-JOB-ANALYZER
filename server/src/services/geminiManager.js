const env = require('../config/env');

// ============================================================
// AI Manager — OpenRouter with 5-Key + Model Rotation
// 5 API keys × 5 models = up to 25 attempts before giving up.
// callGeminiParallel() splits skill lists across keys for speed.
// ============================================================

const API_KEYS = [
  env.OPENROUTER_API_KEY_1,
  env.OPENROUTER_API_KEY_2,
  env.OPENROUTER_API_KEY_3,
  env.OPENROUTER_API_KEY_4,
  env.OPENROUTER_API_KEY_5,
].filter(Boolean);

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Verified free models on OpenRouter (best → fallback)
const FREE_MODELS = [
  'nvidia/nemotron-3-super-120b-a12b:free',  // Best: 120B, excellent JSON output
  'google/gemma-4-26b-a4b-it:free',          // Google Gemma 4 26B
  'nvidia/nemotron-3-ultra-550b-a55b:free',  // NVIDIA 550B
  'nvidia/nemotron-3-nano-30b-a3b:free',     // NVIDIA Nano 30B fast
  'nvidia/nemotron-nano-9b-v2:free',         // Last resort
];

const COOLDOWN_MS = 90 * 1000; // 90 sec cooldown per key+model combo

// Track failures per key+model combo
const failures = {};

function getComboKey(ki, mi) { return `${ki}:${mi}`; }

function isCooledDown(ki, mi) {
  const f = failures[getComboKey(ki, mi)];
  return !f || Date.now() - f.failedAt >= COOLDOWN_MS;
}

function markFailed(ki, mi) {
  const k = getComboKey(ki, mi);
  failures[k] = { failedAt: Date.now(), count: (failures[k]?.count || 0) + 1 };
  console.warn(`[AIManager] key[${ki+1}]+model[${mi}](${FREE_MODELS[mi].split('/')[1]}) marked failed`);
}

// Pick the best available (non-cooled) key index
function getAvailableKeyIndex(startFrom = 0) {
  for (let ki = startFrom; ki < API_KEYS.length; ki++) {
    if (isCooledDown(ki, 0)) return ki; // just check model 0 for now
  }
  return startFrom % API_KEYS.length;
}

/**
 * Single call to OpenRouter with full key×model rotation.
 * Tries all key×model combos before throwing.
 */
async function callGemini(prompt, options = {}) {
  if (API_KEYS.length === 0) {
    throw new Error('NO_API_KEY: No OPENROUTER_API_KEY configured in environment.');
  }

  const maxTokens  = options.maxOutputTokens || 8192;
  const temperature = options.temperature ?? 0.2;
  const preferKeyIdx = options.preferKeyIndex ?? null; // hint which key to try first
  let lastError = null;

  // Build trial order: prefer hint key first if given
  const keyOrder = [...Array(API_KEYS.length).keys()];
  if (preferKeyIdx !== null && preferKeyIdx < API_KEYS.length) {
    // Move preferred key to front
    keyOrder.splice(keyOrder.indexOf(preferKeyIdx), 1);
    keyOrder.unshift(preferKeyIdx);
  }

  for (let mi = 0; mi < FREE_MODELS.length; mi++) {
    for (const ki of keyOrder) {
      if (!isCooledDown(ki, mi)) continue;

      const model = FREE_MODELS[mi];
      const key   = API_KEYS[ki];
      console.log(`[AIManager] Trying key[${ki+1}] + model: ${model.split('/')[1]}`);

      try {
        const body = {
          model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: maxTokens,
          temperature,
          response_format: { type: 'json_object' },
        };

        const response = await fetch(OPENROUTER_BASE_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${key}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:5173',
            'X-Title': 'Job Gap Identifier',
          },
          body: JSON.stringify(body),
        });

        if (response.status === 429 || response.status === 503) {
          const txt = await response.text();
          console.warn(`[AIManager] Rate limited (${response.status}) key[${ki+1}]:`, txt.slice(0, 80));
          markFailed(ki, mi);
          lastError = new Error(`Rate limited: ${response.status}`);
          continue;
        }

        if (response.status === 404 || response.status === 400) {
          const txt = await response.text();
          const err = JSON.parse(txt || '{}')?.error?.message || txt;
          console.warn(`[AIManager] Model unavailable (${response.status}):`, err.slice(0, 80));
          markFailed(ki, mi);
          lastError = new Error(`Model unavailable: ${err}`);
          continue;
        }

        if (!response.ok) {
          const txt = await response.text();
          throw new Error(`OpenRouter ${response.status}: ${txt.slice(0, 200)}`);
        }

        const data = await response.json();

        if (data?.error) {
          const errMsg = data.error.message || JSON.stringify(data.error);
          if (errMsg.includes('ResourceExhausted') || errMsg.includes('limit') || errMsg.includes('quota')) {
            console.warn(`[AIManager] Upstream exhausted key[${ki+1}] model ${model}:`, errMsg.slice(0, 80));
            markFailed(ki, mi);
            lastError = new Error(errMsg);
            continue;
          }
          throw new Error(`AI error: ${errMsg}`);
        }

        const text = data?.choices?.[0]?.message?.content;
        if (!text) throw new Error('Empty response from AI');

        console.log(`[AIManager] ✅ Success with key[${ki+1}] + ${model.split('/')[1]}`);
        return text;

      } catch (err) {
        const msg = err.message || '';
        if (msg.includes('Rate limit') || msg.includes('rate limit') || msg.includes('exhausted') || msg.includes('unavailable')) {
          markFailed(ki, mi);
          lastError = err;
          continue;
        }
        throw err; // non-recoverable
      }
    }
  }

  throw new Error(`AI_UNAVAILABLE: All ${API_KEYS.length} keys × ${FREE_MODELS.length} models exhausted. Last: ${lastError?.message?.slice(0, 100)}`);
}

/**
 * Call AI expecting valid JSON response.
 * Strips markdown code fences if model wraps output.
 */
async function callGeminiJSON(prompt, options = {}) {
  const text = await callGemini(prompt, options);

  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch (_2) {}
    }
    throw new Error(`AI response not valid JSON: ${cleaned.slice(0, 300)}`);
  }
}

/**
 * Generate learning roadmap in PARALLEL — splits skills across keys 4 & 5
 * (and falls back to 1-3 if needed), then merges results.
 * Each batch uses a different preferred key to maximize throughput.
 */
async function generateRoadmapParallel({ missingSkills, resumeData, jobData, experienceLevel }) {
  console.log(`[AIManager] 🚀 Parallel roadmap generation: ${missingSkills.length} skills across ${API_KEYS.length} keys`);

  if (missingSkills.length === 0) return { roadmap: [], total_estimated_weeks: 0, learning_strategy: '' };

  // Split into batches — each key (4 and 5 preferred) gets a chunk
  const batchSize = Math.ceil(missingSkills.length / Math.min(missingSkills.length, API_KEYS.length));
  const batches   = [];
  for (let i = 0; i < missingSkills.length; i += batchSize) {
    batches.push(missingSkills.slice(i, i + batchSize));
  }

  const buildPrompt = (skills, batchIdx) => `You are an expert career coach and ATS optimization specialist.
Create a prioritized learning and optimization roadmap for a candidate.

Candidate:
- Current skills: ${(resumeData?.skills || []).slice(0, 20).join(', ')}
- Experience level: ${experienceLevel || 'junior'}
- Target role: ${jobData?.required_role || jobData?.title || 'Software Developer'}

Items to master/optimize (batch ${batchIdx + 1}):
${skills.map((s, i) => `${i+1}. ${s.skill || s} (Type: ${s.level || 'mandatory'})`).join('\n')}

IMPORTANT INSTRUCTIONS:
- If an item is a "keyword" (Type: keyword), suggest a quick project or resume bullet update to incorporate it.
- If the item is "Resume & ATS Optimization" (Type: critical-meta), generate a step focused on fixing formatting, adding action verbs, and integrating keywords.
- If it's a technical skill (Type: mandatory/preferred), suggest a standard learning path.

For each item return:
- priority: critical|high|medium|low (Make ATS Optimization 'critical')
- reason: 1-sentence why it's needed for the role
- difficulty: beginner|intermediate|advanced
- estimated_hours: realistic number (keywords/ATS should be 1-3 hours)
- prerequisite_skills: array of strings (can be empty)

Return ONLY valid JSON — no markdown, no extra text:
{
  "roadmap": [
    {
      "skill_name": "string",
      "priority": "high",
      "reason": "string",
      "difficulty": "intermediate",
      "estimated_hours": 20,
      "prerequisite_skills": [],
      "order": 1
    }
  ]
}`;

  // Dispatch all batches in parallel — use keys 4 and 5 preferentially (indices 3 and 4)
  const preferredKeyStart = Math.max(0, API_KEYS.length - 2); // keys 4 & 5 = indices 3 & 4
  const batchPromises = batches.map((batch, i) =>
    callGeminiJSON(buildPrompt(batch, i), {
      temperature: 0.15,
      maxOutputTokens: 4096,
      preferKeyIndex: (preferredKeyStart + i) % API_KEYS.length,
    }).catch(err => {
      console.error(`[AIManager] Batch ${i} failed:`, err.message);
      // Return basic fallback for this batch
      return {
        roadmap: batch.map((s, j) => ({
          skill_name: s.skill || s,
          priority: s.level === 'mandatory' ? 'high' : 'medium',
          reason: `Required for ${jobData?.required_role || 'target role'}`,
          difficulty: 'intermediate',
          estimated_hours: 20,
          prerequisite_skills: [],
          order: i * batchSize + j + 1,
        }))
      };
    })
  );

  const results = await Promise.all(batchPromises);

  // Merge all roadmap arrays
  let merged = [];
  let orderOffset = 0;
  for (const result of results) {
    const items = (result.roadmap || []).map((item, idx) => ({ ...item, order: orderOffset + idx + 1 }));
    merged = merged.concat(items);
    orderOffset += items.length;
  }

  // Sort by priority
  const priOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  merged.sort((a, b) => (priOrder[a.priority] ?? 2) - (priOrder[b.priority] ?? 2));

  const totalHours = merged.reduce((s, r) => s + (r.estimated_hours || 0), 0);
  const totalWeeks = Math.ceil(totalHours / 10); // assume 10h/week

  console.log(`[AIManager] ✅ Roadmap merged: ${merged.length} skills, ~${totalWeeks} weeks`);
  return { roadmap: merged, total_estimated_weeks: totalWeeks, learning_strategy: `Learn in priority order. Focus on high-priority skills first.` };
}

module.exports = { callGemini, callGeminiJSON, generateRoadmapParallel };

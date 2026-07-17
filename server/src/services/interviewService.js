const { callGeminiJSON } = require('./geminiManager');
const { z } = require('zod');

const questionSchema = z.object({
  question_number: z.number(),
  question_text: z.string(),
  question_type: z.enum(['multiple-choice','short-answer','concept-explanation','debugging','scenario','project-based']),
  options: z.array(z.object({ label: z.string(), text: z.string() })).optional(),
  correct_answer: z.string().optional(),
  max_score: z.number().default(10),
  difficulty: z.enum(['easy','medium','hard']),
  concept_being_tested: z.string(),
  is_mandatory_practical: z.boolean().default(false),
});

const questionsSchema = z.object({
  questions: z.array(questionSchema),
});

/**
 * Generate interview questions for a skill.
 */
async function generateInterviewQuestions({ skillName, experienceLevel, targetJobRole, jobDescription, completedResources, userProjects }) {
  const prompt = `You are an expert technical interviewer. Generate a mock interview for the skill: "${skillName}".

Context:
- Candidate experience level: ${experienceLevel || 'junior'}
- Target job role: ${targetJobRole || 'Software Developer'}
- Learning resources completed: ${(completedResources || []).join(', ') || 'standard documentation'}
- Candidate projects: ${(userProjects || []).map(p => p.name).join(', ') || 'none specified'}
- Job description snippet: ${jobDescription?.slice(0, 500) || 'not provided'}

Requirements:
- Generate exactly 10 questions total
- Include at least 2 practical/project-based questions (mark is_mandatory_practical: true)
- Start with easier questions and progressively increase difficulty
- Use a mix of: concept-explanation, short-answer, scenario, debugging, and project-based types
- For multiple-choice questions, provide exactly 4 options (A,B,C,D) and correct_answer
- Each question tests a specific concept

Return ONLY valid JSON:
{
  "questions": [
    {
      "question_number": 1,
      "question_text": "string",
      "question_type": "multiple-choice|short-answer|concept-explanation|debugging|scenario|project-based",
      "options": [{"label":"A","text":"..."},{"label":"B","text":"..."},{"label":"C","text":"..."},{"label":"D","text":"..."}],
      "correct_answer": "A|B|C|D (only for MCQ)",
      "max_score": 10,
      "difficulty": "easy|medium|hard",
      "concept_being_tested": "string",
      "is_mandatory_practical": false
    }
  ]
}`;

  const raw = await callGeminiJSON(prompt, { temperature: 0.3, maxOutputTokens: 4096 });
  const validated = questionsSchema.parse(raw);
  return validated.questions;
}

/**
 * Evaluate a single interview answer.
 */
async function evaluateAnswer({ questionText, questionType, correctAnswer, userAnswer, skillName, experienceLevel }) {
  const prompt = `You are a technical interviewer evaluating a candidate's answer.

Skill being tested: ${skillName}
Question: ${questionText}
Question Type: ${questionType}
${correctAnswer ? `Correct answer (for MCQ): ${correctAnswer}` : ''}
Candidate's answer: ${userAnswer || '(no answer provided)'}
Candidate experience level: ${experienceLevel || 'junior'}

Evaluate the answer on a scale of 0-10 for each dimension:
- technical_correctness: Is the answer technically accurate?
- concept_clarity: Does the candidate clearly understand the concept?
- practical_understanding: Can they apply this in a real situation?
- relevance: Is the answer relevant to the question?
- completeness: Is the answer complete?
- communication_quality: Is the explanation clear and well-structured?

Return ONLY valid JSON:
{
  "score": number (0-10 overall),
  "technical_correctness": number,
  "concept_clarity": number,
  "practical_understanding": number,
  "relevance": number,
  "completeness": number,
  "communication_quality": number,
  "correct_points": "what the candidate got right",
  "missing_points": "what was missing or incorrect",
  "improved_answer": "an ideal concise answer to this question"
}`;

  const raw = await callGeminiJSON(prompt, { temperature: 0.1 });
  return raw;
}

/**
 * Generate final interview feedback after all answers evaluated.
 */
async function generateInterviewFeedback({ skillName, questions, answers, overallScore, passed }) {
  const prompt = `You are a technical interviewer providing final feedback for a mock interview.

Skill: ${skillName}
Overall Score: ${overallScore}%
Result: ${passed ? 'PASSED' : 'FAILED'}

Questions and scores summary:
${questions.map((q, i) => `Q${i+1} (${q.concept_being_tested}): ${answers[i]?.score || 0}/10`).join('\n')}

Provide constructive, empathetic feedback. Return ONLY valid JSON:
{
  "strengths": ["what the candidate did well"],
  "weaknesses": ["areas needing improvement"],
  "recommendation": "specific actionable advice",
  "topics_to_review": ["specific topics to study more"],
  "encouragement": "a short motivational message"
}`;

  return callGeminiJSON(prompt, { temperature: 0.3 });
}

module.exports = { generateInterviewQuestions, evaluateAnswer, generateInterviewFeedback };

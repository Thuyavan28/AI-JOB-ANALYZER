require('dotenv').config();
const { z } = require('zod');

const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  SUPABASE_ANON_KEY: z.string().min(20),
  OPENROUTER_API_KEY_1: z.string().optional(),
  OPENROUTER_API_KEY_2: z.string().optional(),
  OPENROUTER_API_KEY_3: z.string().optional(),
  OPENROUTER_API_KEY_4: z.string().optional(),
  OPENROUTER_API_KEY_5: z.string().optional(),
  JWT_SECRET: z.string().min(16),
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MAX_FILE_SIZE_MB: z.string().default('5'),
});

let env;
try {
  env = envSchema.parse(process.env);
} catch (err) {
  console.error('❌ Environment variable validation failed:');
  console.error(err.flatten().fieldErrors);
  process.exit(1);
}

module.exports = env;

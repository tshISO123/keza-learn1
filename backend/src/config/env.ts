import { z } from 'zod';

/**
 * Validates process.env once at startup. The app refuses to boot with a
 * missing or weak secret instead of failing later on the first request.
 */
const isProd = process.env.NODE_ENV === 'production';

const secret = (name: string) =>
  z
    .string({ required_error: `${name} is required` })
    .min(isProd ? 32 : 16, `${name} must be at least ${isProd ? 32 : 16} characters`)
    .refine((v) => !/change_this|changeme|secret$/i.test(v), `${name} looks like a placeholder value`);

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url('DATABASE_URL must be a postgres connection URL'),
  AT_SECRET: secret('AT_SECRET'),
  RT_SECRET: secret('RT_SECRET'),
  // Gemini key: server-side only. Never exposed to the browser.
  API_KEY: z.string().min(1, 'API_KEY (Gemini) is required'),
  YOUTUBE_API_KEY: z.string().optional(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  // Comma-separated list of allowed browser origins, e.g. "https://app.example.com"
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(raw);
  if (parsed.success === false) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  if (parsed.data.AT_SECRET === parsed.data.RT_SECRET) {
    throw new Error('Invalid environment configuration:\n  - AT_SECRET and RT_SECRET must be different');
  }
  return parsed.data;
}

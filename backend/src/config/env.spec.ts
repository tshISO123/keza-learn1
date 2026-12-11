import { describe, it, expect } from 'vitest';
import { validateEnv } from './env';

const base = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://keza:pw@localhost:5432/kezadb',
  AT_SECRET: 'a'.repeat(24),
  RT_SECRET: 'b'.repeat(24),
  API_KEY: 'test-gemini-key',
} as NodeJS.ProcessEnv;

describe('validateEnv', () => {
  it('accepts a complete development config and applies defaults', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.CORS_ORIGINS).toBe('http://localhost:5173');
  });

  it('rejects a missing Gemini key', () => {
    expect(() => validateEnv({ ...base, API_KEY: undefined })).toThrow(/API_KEY/);
  });

  it('rejects placeholder secrets', () => {
    expect(() => validateEnv({ ...base, AT_SECRET: 'change_this_secret_in_prod' })).toThrow(/placeholder/);
  });

  it('rejects identical access and refresh secrets', () => {
    expect(() => validateEnv({ ...base, RT_SECRET: base.AT_SECRET })).toThrow(/must be different/);
  });

  it('rejects a malformed DATABASE_URL', () => {
    expect(() => validateEnv({ ...base, DATABASE_URL: 'not a url' })).toThrow(/DATABASE_URL/);
  });
});

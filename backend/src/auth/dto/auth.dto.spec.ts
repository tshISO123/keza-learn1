import 'reflect-metadata';
import { describe, it, expect } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto, Role } from './auth.dto';

const errorsFor = async (body: Record<string, unknown>) =>
  (await validate(plainToInstance(RegisterDto, body))).map((e) => e.property);

const valid = { email: 'learner@example.test', password: 'a-long-passphrase', name: 'Test Learner' };

describe('RegisterDto', () => {
  it('accepts a valid student signup', async () => {
    expect(await errorsFor({ ...valid, role: Role.STUDENT })).toEqual([]);
  });

  it('never allows ADMIN to be self-assigned', async () => {
    expect(await errorsFor({ ...valid, role: Role.ADMIN })).toContain('role');
  });

  it('requires at least 10 characters for a new password', async () => {
    expect(await errorsFor({ ...valid, password: 'short1234' })).toContain('password');
  });

  it('requires a valid email', async () => {
    expect(await errorsFor({ ...valid, email: 'not-an-email' })).toContain('email');
  });
});

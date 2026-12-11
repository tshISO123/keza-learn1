import { describe, it, expect } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { MathService } from './math.service';

// Runs the real pipeline.py through Python (needs python on PATH, or PYTHON_BIN).
describe('MathService (real Python pipeline)', () => {
  const service = new MathService();

  it('computes roots and turning point for y = x^2 - 5x + 6', async () => {
    const r = await service.processQuadratic(1, -5, 6);
    expect(r.real_roots).toEqual([2, 3]);
    expect(r.vertex).toEqual([2.5, -0.25]);
    expect(r.svg.startsWith('<svg')).toBe(true);
  });

  it('turns invalid input into a 400', async () => {
    await expect(service.processQuadratic(0, 1, 1)).rejects.toBeInstanceOf(BadRequestException);
  });
});

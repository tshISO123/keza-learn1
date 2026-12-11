import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadGatewayException, HttpException } from '@nestjs/common';
import { AiProxyService, PROXY_MODEL } from './ai-proxy.service';

const canvasTool = { functionDeclarations: [{ name: 'updateCanvas', description: 'draw', parameters: { type: 'OBJECT' } }] };
const body = (withTools = true) => ({
  contents: [{ role: 'user', parts: [{ text: 'plot y = x^2' }] }],
  config: { systemInstruction: 'You are a tutor', ...(withTools ? { tools: [canvasTool] } : {}) },
});

describe('AiProxyService', () => {
  let billing: any;
  let models: any;
  let service: AiProxyService;

  beforeEach(() => {
    billing = { checkQuota: vi.fn().mockResolvedValue(true), recordUsage: vi.fn().mockResolvedValue(undefined) };
    models = { generateContent: vi.fn(), generateContentStream: vi.fn() };
    service = new AiProxyService(billing);
    (service as any).client = { models }; // no network: inject a fake Gemini client
  });

  it('always uses the server-chosen model and records usage for the school', async () => {
    models.generateContent.mockResolvedValue({ text: 'ok', functionCalls: undefined });
    await expect(service.generate('org-1', body() as any)).resolves.toEqual({ text: 'ok', toolCalls: undefined });
    expect(models.generateContent.mock.calls[0][0].model).toBe(PROXY_MODEL);
    expect(billing.recordUsage).toHaveBeenCalledWith('org-1', PROXY_MODEL, expect.any(Number), 2);
  });

  it('returns 402 when the school quota is used up, without calling Gemini', async () => {
    billing.checkQuota.mockResolvedValue(false);
    const err = await service.generate('org-1', body() as any).catch((e) => e);
    expect(err).toBeInstanceOf(HttpException);
    expect(err.getStatus()).toBe(402);
    expect(models.generateContent).not.toHaveBeenCalled();
  });

  it('passes through calls to tools the request declared', async () => {
    models.generateContent.mockResolvedValue({ text: '', functionCalls: [{ name: 'updateCanvas', args: { mode: 'graph' } }] });
    const res = await service.generate(null, body() as any);
    expect(res.toolCalls).toEqual([{ name: 'updateCanvas', args: { mode: 'graph' } }]);
  });

  it('rejects calls to tools the request did not declare', async () => {
    models.generateContent.mockResolvedValue({ text: '', functionCalls: [{ name: 'deleteAllStudents', args: {} }] });
    await expect(service.generate(null, body() as any)).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('rejects tool arguments carrying script or event-handler markup', async () => {
    models.generateContent.mockResolvedValue({
      text: '',
      functionCalls: [{ name: 'updateCanvas', args: { svg: '<svg><circle onload="alert(1)"/></svg>' } }],
    });
    await expect(service.generate(null, body() as any)).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('does not flag ordinary maths text as markup', async () => {
    models.generateContent.mockResolvedValue({
      text: '',
      functionCalls: [{ name: 'updateCanvas', args: { label: 'x = one = 1, a < b and b > c' } }],
    });
    await expect(service.generate(null, body() as any)).resolves.toBeDefined();
  });

  it('streams chunks and records usage once the stream ends', async () => {
    models.generateContentStream.mockResolvedValue((async function* () {
      yield { text: 'Hel' };
      yield { text: 'lo' };
    })());
    const chunks: string[] = [];
    for await (const c of service.stream('org-1', body(false) as any)) chunks.push(c.textDelta);
    expect(chunks.join('')).toBe('Hello');
    expect(billing.recordUsage).toHaveBeenCalledWith('org-1', PROXY_MODEL, expect.any(Number), 5);
  });
});

describe('AiProxyService upstream errors', () => {
  it('maps a Gemini failure to a 502 without leaking details', async () => {
    const billing = { checkQuota: vi.fn().mockResolvedValue(true), recordUsage: vi.fn() };
    const service = new AiProxyService(billing as any);
    (service as any).client = { models: { generateContent: vi.fn().mockRejectedValue(new Error('API key not valid: secret-detail')) } };
    const err = await service.generate(null, body() as any).catch((e) => e);
    expect(err).toBeInstanceOf(BadGatewayException);
    expect(JSON.stringify(err.getResponse())).not.toContain('secret-detail');
    expect(billing.recordUsage).not.toHaveBeenCalled();
  });
});

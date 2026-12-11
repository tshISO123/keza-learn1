import { BadGatewayException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Content, GoogleGenAI } from '@google/genai';
import { BillingService } from '../billing/billing.service';
import { ProxyGenerateDto } from './dto/proxy.dto';

/** The only model the browser may use through the proxy. Chosen server-side. */
export const PROXY_MODEL = 'gemini-3-flash-preview';

export interface ProxyChunk {
  textDelta: string;
  toolCalls?: { name: string; args: unknown }[];
}

/**
 * Server-side gateway for Gemini calls that start in the browser
 * (tutor agents, graphing lab, parent reports). The API key never leaves
 * the server; the client cannot pick the model or exceed its school's quota.
 */
@Injectable()
export class AiProxyService {
  private readonly logger = new Logger(AiProxyService.name);
  private client: GoogleGenAI | null = null;

  constructor(
    private readonly billing: BillingService,
  ) {}

  private gemini(): GoogleGenAI {
    if (!this.client) this.client = new GoogleGenAI({ apiKey: process.env.API_KEY });
    return this.client;
  }

  private buildRequest(dto: ProxyGenerateDto) {
    const c = dto.config ?? {};
    return {
      model: PROXY_MODEL,
      contents: dto.contents as Content[],
      config: {
        systemInstruction: c.systemInstruction,
        temperature: c.temperature,
        maxOutputTokens: c.maxOutputTokens,
        responseMimeType: c.responseMimeType,
        responseSchema: c.responseSchema,
        tools: c.tools,
      },
    };
  }

  private inputSize(dto: ProxyGenerateDto): number {
    return JSON.stringify(dto.contents).length + (dto.config?.systemInstruction?.length ?? 0);
  }

  private async assertQuota(orgId: string | null) {
    if (orgId && !(await this.billing.checkQuota(orgId))) {
      throw new HttpException('School AI credits exceeded. Contact administration.', HttpStatus.PAYMENT_REQUIRED);
    }
  }

  private declaredTools(dto: ProxyGenerateDto): Set<string> {
    const names = new Set<string>();
    for (const t of dto.config?.tools ?? []) {
      for (const fd of (t as any)?.functionDeclarations ?? []) if (fd?.name) names.add(fd.name);
    }
    return names;
  }

  /** The model may only call tools the request declared, and may not smuggle script into SVG. */
  private toolCalls(declared: Set<string>, calls?: { name?: string; args?: unknown }[]) {
    if (!calls?.length) return undefined;
    return calls.map((fc) => {
      if (!fc.name || !declared.has(fc.name)) {
        this.logger.warn(`Model called undeclared tool "${fc.name}"; rejected.`);
        throw new BadGatewayException('AI response called an undeclared tool.');
      }
      const serialized = JSON.stringify(fc.args ?? {});
      if (/<script|javascript:|<[^>]*\son[a-z]+\s*=/i.test(serialized)) {
        throw new BadGatewayException('AI response contained unsafe markup.');
      }
      return { name: fc.name, args: fc.args };
    });
  }

  /** Upstream (Gemini) failures become a 502 with a generic message; details stay in the server log. */
  private async upstream<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (e: any) {
      const status = e?.status ?? e?.code;
      const firstLine = String(e?.message ?? e).split(/\r?\n/)[0].slice(0, 200);
      this.logger.error(`Gemini call failed${status ? ` (${status})` : ''}: ${firstLine}`);
      throw new BadGatewayException('The AI service is unavailable. Please try again.');
    }
  }

  async generate(orgId: string | null, dto: ProxyGenerateDto) {
    await this.assertQuota(orgId);
    const res = await this.upstream(() => this.gemini().models.generateContent(this.buildRequest(dto)));
    const text = res.text ?? '';
    if (orgId) await this.billing.recordUsage(orgId, PROXY_MODEL, this.inputSize(dto), text.length);
    return { text, toolCalls: this.toolCalls(this.declaredTools(dto), res.functionCalls) };
  }

  async *stream(orgId: string | null, dto: ProxyGenerateDto): AsyncGenerator<ProxyChunk> {
    await this.assertQuota(orgId);
    const stream = await this.upstream(() => this.gemini().models.generateContentStream(this.buildRequest(dto)));
    const declared = this.declaredTools(dto);
    let outChars = 0;
    try {
      for await (const chunk of stream) {
        const textDelta = chunk.text ?? '';
        outChars += textDelta.length;
        yield { textDelta, toolCalls: this.toolCalls(declared, chunk.functionCalls) };
      }
    } finally {
      if (orgId) await this.billing.recordUsage(orgId, PROXY_MODEL, this.inputSize(dto), outChars);
    }
  }
}

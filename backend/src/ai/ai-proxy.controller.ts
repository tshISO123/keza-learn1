import { Body, Controller, HttpCode, HttpStatus, Logger, Post, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { resolveOrganizationId } from '../common/tenant/tenant.util';
import { AiProxyService } from './ai-proxy.service';
import { ProxyGenerateDto } from './dto/proxy.dto';

/**
 * Authenticated Gemini gateway for browser-side features.
 * Per-user limit: 30 requests/minute (on top of the global limit).
 */
@Controller('ai')
@UseGuards(AtGuard)
export class AiProxyController {
  private readonly logger = new Logger(AiProxyController.name);

  constructor(private readonly proxy: AiProxyService) {}

  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  generate(@GetCurrentUser() user: any, @Body() dto: ProxyGenerateDto) {
    return this.proxy.generate(resolveOrganizationId(user), dto);
  }

  /** Streams newline-delimited JSON: one {"textDelta","toolCalls"} object per line. */
  @Post('stream')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async stream(@GetCurrentUser() user: any, @Body() dto: ProxyGenerateDto, @Res() res: Response) {
    res.status(HttpStatus.OK);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Accel-Buffering', 'no');
    try {
      for await (const chunk of this.proxy.stream(resolveOrganizationId(user), dto)) {
        res.write(JSON.stringify(chunk) + '\n');
      }
    } catch (e) {
      const status = (e as any)?.getStatus?.() ?? 502;
      this.logger.warn(`Stream failed (${status}): ${(e as Error).message}`);
      if (!res.headersSent) res.status(status);
      res.write(JSON.stringify({ error: status === 402 ? 'quota_exceeded' : 'upstream_error' }) + '\n');
    } finally {
      res.end();
    }
  }
}

import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

const withTimeout = <T>(p: Promise<T>, ms: number, what: string) =>
  Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${what} timed out`)), ms))]);

/** First line only: never echo connection strings or stack traces to callers. */
const firstLine = (e: Error) => String(e?.message || e).split(/\r?\n/)[0].slice(0, 120);

@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('analytics') private readonly queue: Queue,
  ) {}

  /** Liveness: the process is up. */
  @Get()
  check() {
    return { status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() };
  }

  /** Readiness: PostgreSQL answers with pgvector installed, and Redis answers. */
  @Get('ready')
  async ready() {
    const [database, redis] = await Promise.all([
      withTimeout(
        this.prisma.$queryRaw<{ extname: string }[]>`SELECT extname FROM pg_extension WHERE extname = 'vector'`,
        2000,
        'database',
      )
        .then((rows) => (rows.length ? 'ok' : 'pgvector extension missing'))
        .catch((e: Error) => `down: ${firstLine(e)}`),
      withTimeout(this.queue.getJobCounts('waiting'), 2000, 'redis')
        .then(() => 'ok')
        .catch((e: Error) => `down: ${firstLine(e)}`),
    ]);
    const body = { status: database === 'ok' && redis === 'ok' ? 'ready' : 'not_ready', database, redis };
    if (body.status !== 'ready') throw new ServiceUnavailableException(body);
    return body;
  }
}

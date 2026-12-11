import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VectorStoreService, VectorRecord } from './vector-store.service';

const record = (i: number, userId = 'u1'): VectorRecord => ({
  id: `rec-${i}`,
  userId,
  content: `Content ${i}`,
  vector: [0.1, 0.2, 0.3],
  metadata: { timestamp: 1, type: 'insight' },
});

/** Waits until the service's internal write queue has drained. */
const drain = async (service: VectorStoreService) => {
  for (let i = 0; i < 500 && ((service as any).isProcessingQueue || (service as any).writeQueue.length); i++) {
    await new Promise((r) => setTimeout(r, 1));
  }
};

describe('VectorStoreService', () => {
  let prisma: any;
  let service: VectorStoreService;
  let inFlight: number;
  let maxInFlight: number;
  let written: string[];

  beforeEach(() => {
    inFlight = 0;
    maxInFlight = 0;
    written = [];
    prisma = {
      // Tagged-template call: (strings, ...values). values[0] is the record id.
      $executeRaw: vi.fn(async (_strings: TemplateStringsArray, ...values: unknown[]) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((r) => setTimeout(r, 1));
        written.push(values[0] as string);
        inFlight--;
        return 1;
      }),
      $queryRaw: vi.fn(async () => [{ id: 'rec-1', userId: 'u1', content: 'c', metadata: {}, score: 0.9 }]),
    };
    service = new VectorStoreService(prisma);
  });

  it('persists 50 concurrent writes, one at a time, with no loss or duplicates', async () => {
    await Promise.all(Array.from({ length: 50 }, (_, i) => service.addRecord(record(i))));
    await drain(service);

    expect(written).toHaveLength(50);
    expect(new Set(written).size).toBe(50);
    expect(maxInFlight).toBe(1); // the queue serialises writes
  });

  it('sends values as bound parameters, never interpolated into the SQL text', async () => {
    const hostile = "x'); DROP TABLE \"Memory\"; --";
    await service.addRecord({ ...record(1), content: hostile });
    await drain(service);

    const [strings, ...values] = prisma.$executeRaw.mock.calls[0];
    expect(strings.join('?')).not.toContain('DROP TABLE');
    expect(values).toContain(hostile);
  });

  it('keeps processing after a failed write', async () => {
    prisma.$executeRaw.mockRejectedValueOnce(new Error('db down'));
    await Promise.all([service.addRecord(record(1)), service.addRecord(record(2))]);
    await drain(service);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(2);
  });

  it('searches by user and clamps the limit to 1..50', async () => {
    const results = await service.search('u1', [0.1, 0.2], 1000);
    expect(results[0]).toMatchObject({ id: 'rec-1', userId: 'u1', vector: [] });
    const values = prisma.$queryRaw.mock.calls[0].slice(1);
    expect(values).toContain('u1');
    expect(values).toContain(50);
  });

  it('returns [] for an empty query vector without touching the database', async () => {
    expect(await service.search('u1', [])).toEqual([]);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});

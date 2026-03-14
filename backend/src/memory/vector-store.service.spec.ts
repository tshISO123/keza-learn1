
import { Test, TestingModule } from '@nestjs/testing';
import { VectorStoreService, VectorRecord } from './vector-store.service';

declare const jest: any;
declare const describe: any;
declare const beforeEach: any;
declare const it: any;
declare const expect: any;

describe('VectorStoreService Concurrency Stress Test', () => {
  let service: VectorStoreService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [VectorStoreService],
    }).compile();

    service = module.get<VectorStoreService>(VectorStoreService);
  });

  it('should handle 50 simultaneous writes without data loss (Thread Safety Check)', async () => {
    const REQUEST_COUNT = 50;
    
    // Generate 50 unique records
    const records: VectorRecord[] = Array.from({ length: REQUEST_COUNT }, (_, i) => ({
      id: `task-${i}`,
      userId: 'test-user',
      content: `Content ${i}`,
      vector: [0.1, 0.2, 0.3],
      metadata: { timestamp: Date.now(), type: 'insight' }
    }));

    // Trigger all 50 writes simultaneously (Parallel Concurrency)
    await Promise.all(records.map(record => service.addRecord(record)));

    // We need to wait for the internal write queue to drain
    // because addRecord is fire-and-forget inside the queue pattern.
    let attempts = 0;
    while ((service as any).writeQueue.length > 0 && attempts < 10) {
        await new Promise(resolve => setTimeout(resolve, 50));
        attempts++;
    }

    // Verify consistency
    const results = await service.search('test-user', [0.1, 0.2, 0.3], 100);
    
    // To check total count without using search limits, we access the store snapshot
    const finalStore = (service as any).store;
    
    console.log(`Stress Test: Expected 50, Found ${finalStore.length}`);
    
    expect(finalStore.length).toBe(REQUEST_COUNT);
    
    // Verify uniqueness (Check for duplicate IDs caused by race conditions)
    const uniqueIds = new Set(finalStore.map((r: any) => r.id));
    expect(uniqueIds.size).toBe(REQUEST_COUNT);
  });

  it('should not deadlock when search and add occur simultaneously', async () => {
      // Simulate a search running while writes are happening
      const writePromise = Promise.all(Array.from({ length: 20 }).map((_, i) => 
          service.addRecord({ id: `w-${i}`, userId: 'u1', content: 'c', vector: [1], metadata: { timestamp: Date.now(), type: 'insight' } })
      ));
      
      const searchPromise = service.search('u1', [1], 5);
      
      const results = await Promise.all([writePromise, searchPromise]);
      expect(results[1]).toBeDefined(); // Search should return even if queue is busy
  });
});

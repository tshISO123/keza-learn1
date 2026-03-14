
import { runInParallel, TaskResult } from './TaskRunner';

/**
 * Keza Concurrency Stress Tester (v1.0)
 * Purpose: Detect deadlocks and race conditions in parallel workflows.
 */
export class ConcurrencyStressTester {
    
    /**
     * Simulates 50 simultaneous I/O tasks through the TaskRunner.
     */
    static async testTaskRunner(concurrencyLimit: number = 5) {
        const REQUEST_COUNT = 50;
        const tasks = Array.from({ length: REQUEST_COUNT }, (_, i) => ({
            id: i,
            delay: Math.random() * 500 // Randomize latency to trigger race conditions
        }));

        console.log(`%c[STRESS TEST] Starting ${REQUEST_COUNT} tasks with limit: ${concurrencyLimit}`, 'color: #f59e0b; font-weight: bold;');
        
        const startTime = performance.now();
        const logs: { id: number; start: number; end: number }[] = [];

        const results = await runInParallel(tasks, concurrencyLimit, async (task) => {
            const start = performance.now();
            
            // Simulate network/disk I/O
            await new Promise(resolve => setTimeout(resolve, task.delay));
            
            const end = performance.now();
            logs.push({ id: task.id, start, end });
            
            return `Result ${task.id}`;
        });

        const endTime = performance.now();
        const totalDuration = endTime - startTime;

        // VERIFICATION LOGIC
        const successCount = results.filter(r => r.status === 'fulfilled').length;
        const isCountCorrect = successCount === REQUEST_COUNT;
        
        console.table(logs.sort((a, b) => a.id - b.id));
        
        console.log(`%c[STRESS TEST] COMPLETED in ${totalDuration.toFixed(2)}ms`, 'color: #10b981; font-weight: bold;');
        console.log(`Expected: ${REQUEST_COUNT}, Actual: ${successCount}`);
        
        if (!isCountCorrect) {
            console.error("[STRESS TEST] CRITICAL: Data loss detected! Race condition present.");
        } else {
            console.log("[STRESS TEST] SUCCESS: No data lost.");
        }

        return { successCount, totalDuration, logs };
    }
}

// Expose to window for manual console testing
if (typeof window !== 'undefined') {
    (window as any).runStressTest = () => ConcurrencyStressTester.testTaskRunner();
}

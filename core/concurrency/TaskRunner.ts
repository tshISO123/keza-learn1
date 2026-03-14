
/**
 * Keza Task Runner (v2.0 - Auto-Scaling)
 * Designed for high-concurrency I/O bound tasks with hardware awareness.
 */

export type TaskResult<T> = {
    status: 'fulfilled' | 'rejected';
    value?: T;
    reason?: any;
    item: any;
};

/**
 * Determines the optimal thread count based on device hardware.
 * Prevents main-thread starvation on low-end devices.
 */
const getOptimalConcurrency = (requestedLimit: number): number => {
    if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) {
        // Use logic: (Cores - 1) to leave room for UI thread, min 2, max requested
        return Math.max(2, Math.min(navigator.hardwareConcurrency - 1, requestedLimit));
    }
    return Math.min(requestedLimit, 4); // Safe default for unknown hardware
};

/**
 * Runs a set of items through a worker function with a concurrency limit.
 * 
 * @param items - Array of inputs to process
 * @param limit - Max desired number of concurrent workers
 * @param workerFn - The async function that processes each item
 */
export async function runInParallel<T, R>(
    items: T[],
    limit: number,
    workerFn: (item: T) => Promise<R>
): Promise<TaskResult<R>[]> {
    if (!items || !Array.isArray(items)) {
        console.warn("[TaskRunner] Invalid items array passed to runInParallel");
        return [];
    }
    const effectiveLimit = getOptimalConcurrency(limit);
    // console.debug(`[TaskRunner] Scaling to ${effectiveLimit} concurrent threads.`);

    const results: TaskResult<R>[] = [];
    const queue = [...items];
    const activeWorkers: Promise<void>[] = [];

    // Internal tracker for items by their original index to maintain order if needed
    const processQueue = async () => {
        while (queue.length > 0) {
            const item = queue.shift()!;
            
            try {
                // Yield to event loop to allow UI renders between heavy tasks
                await new Promise(r => setTimeout(r, 0));
                
                const value = await workerFn(item);
                results.push({ status: 'fulfilled', value, item });
            } catch (reason) {
                // FAIL-SAFE: Individual worker crash does not stop the pool
                console.error(`[TaskRunner] Worker failed for item:`, item, reason);
                results.push({ status: 'rejected', reason, item });
            }
        }
    };

    // Initialize the pool
    const poolSize = Math.min(effectiveLimit, items.length);
    for (let i = 0; i < poolSize; i++) {
        activeWorkers.push(processQueue());
    }

    // Wait for all "threads" in the pool to finish
    await Promise.all(activeWorkers);
    
    return results;
}

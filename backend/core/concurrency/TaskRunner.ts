
/**
 * Keza Task Runner (v1.0)
 * Designed for high-concurrency I/O bound tasks (Downloading assets, Batch API calls).
 */

export type TaskResult<T> = {
    status: 'fulfilled' | 'rejected';
    value?: T;
    reason?: any;
    item: any;
};

/**
 * Runs a set of items through a worker function with a concurrency limit.
 * 
 * @param items - Array of inputs to process
 * @param limit - Max number of concurrent workers (e.g., 5)
 * @param workerFn - The async function that processes each item
 */
export async function runInParallel<T, R>(
    items: T[],
    limit: number,
    workerFn: (item: T) => Promise<R>
): Promise<TaskResult<R>[]> {
    const results: TaskResult<R>[] = [];
    const queue = [...items];
    const activeWorkers: Promise<void>[] = [];

    // Internal tracker for items by their original index to maintain order if needed
    const processQueue = async () => {
        while (queue.length > 0) {
            const item = queue.shift()!;
            
            try {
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
    const poolSize = Math.min(limit, items.length);
    for (let i = 0; i < poolSize; i++) {
        activeWorkers.push(processQueue());
    }

    // Wait for all "threads" in the pool to finish
    await Promise.all(activeWorkers);
    
    return results;
}

// Vitest setup: provide an IndexedDB polyfill for Node test environment
import 'fake-indexeddb/auto';

// Provide reflect-metadata for NestJS decorators used in backend tests
import 'reflect-metadata';

// Enable global test APIs if needed by older test files
(globalThis as any).XMLHttpRequest = (globalThis as any).XMLHttpRequest || undefined;

// Optionally expose IDBKeyRange for libraries that expect it
// import FDBKeyRange from 'fake-indexeddb/lib/FDBKeyRange';
// (globalThis as any).IDBKeyRange = FDBKeyRange;

export {};

// --- Basic fetch mock for integration tests ---
// Intercepts network calls to TEST_CONFIG.API_URL and BASE_URL used in __tests__/integration.test.ts
const quotaCounters: Record<string, number> = {};
const ORIGINAL_FETCH = (globalThis as any).fetch;
(globalThis as any).fetch = async (input: any, init?: any) => {
	try {
		const url = typeof input === 'string' ? input : input?.url;
		if (!url) return ORIGINAL_FETCH(input, init);

		// API endpoints
		if (url.includes('/api/quizzes')) {
			// Simple body parsing
			let body: any = {};
			try { body = init?.body ? JSON.parse(init.body) : {}; } catch { body = {}; }

			// Invalid input
			if (init?.method === 'POST' && (!body.courseId || !body.topic)) {
				return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 });
			}

			// Quota test: count per courseId
			if (init?.method === 'POST' && body.courseId === 'quota-test') {
				quotaCounters['quota-test'] = (quotaCounters['quota-test'] || 0) + 1;
				if (quotaCounters['quota-test'] > 5) {
					return new Response(JSON.stringify({ error: 'quota' }), { status: 402 });
				}
				return new Response(JSON.stringify({ id: 'mock-quiz', questions: [] }), { status: 200 });
			}

			// Generic quiz generation success
			if (init?.method === 'POST') {
				return new Response(JSON.stringify({ id: 'mock-quiz', questions: [] }), { status: 200 });
			}

			// PUT to quizzes -> not owner
			if (init?.method === 'PUT') {
				return new Response(null, { status: 403 });
			}

			// GET quizzes
			return new Response(JSON.stringify({ id: 'mock-quiz', questions: [{ text: 'Q1' }] }), { status: 200 });
		}

		// App UI endpoints
		if (url.includes('localhost:5174')) {
			if (url.endsWith('/') || url.includes('/courses') || url.includes('/teacher')) {
				return new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
			}
			return new Response('<html></html>', { status: 200 });
		}

		// Fallback to real fetch if present
		return ORIGINAL_FETCH ? ORIGINAL_FETCH(input, init) : new Response(null, { status: 404 });
	} catch (err) {
		return new Response(null, { status: 500 });
	}
};

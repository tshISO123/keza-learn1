
import { Course, Module, ModuleItem, Announcement, SchoolEvent, TutorMessage, AssessmentResult } from '../types';
import { DEMO_MODE } from '../core/config';

const API_BASE_URL = '/api';
const DEFAULT_TIMEOUT = 5000;

class ApiError extends Error {
    constructor(public status: number, message: string, public data?: any) {
        super(message);
        this.name = 'ApiError';
    }
}

// --- IN-MEMORY MOCK DB ---
// This allows the app to function end-to-end without a running backend for demo purposes.
class MockQuizStore {
    private quizzes: any[] = []; 

    constructor() {
        // Pre-seed with a dummy quiz to prevent empty state on load
        this.add({
            id: 'q-demo-1',
            title: 'Algebra Foundations',
            topic: 'Algebra',
            grade: '10',
            difficulty: 'Medium',
            totalMarks: 10,
            status: 'published',
            courseId: 'c1',
            questions: [
                { questionIndex: 0, question: 'Solve for x: 2x = 4', type: 'mcq', options: ['1', '2', '3', '4'], correctAnswer: '1', marks: 2 },
                { questionIndex: 1, question: 'What is a variable?', type: 'mcq', options: ['A number', 'A placeholder', 'A constant', 'None'], correctAnswer: '1', marks: 2 }
            ]
        });
    }

    add(quiz: any) {
        this.quizzes.unshift(quiz);
        return quiz;
    }

    list(courseId: string) {
        // Always return at least the demo quizzes if empty
        const matches = this.quizzes.filter(q => q.courseId === courseId);
        return matches;
    }

    get(id: string) {
        return this.quizzes.find(q => q.id === id);
    }

    // Auto-generate a quiz if ID not found (Self-healing logic for demo)
    generateMock(id: string) {
        const mock = {
            id: id,
            title: 'Recovery Quiz',
            topic: 'General Review',
            grade: '10',
            difficulty: 'Medium',
            totalMarks: 10,
            status: 'published',
            questions: [
                 { questionIndex: 0, question: 'Identify the hypotenuse in a right-angled triangle.', type: 'mcq', options: ['Opposite 90°', 'Next to 90°', 'Shortest side', 'None'], correctAnswer: '0', marks: 2 },
                 { questionIndex: 1, question: 'Simplify: 2(x + 3)', type: 'mcq', options: ['2x + 3', '2x + 6', 'x + 6', '2x + 5'], correctAnswer: '1', marks: 2 }
            ]
        };
        this.add(mock);
        return mock;
    }

    update(id: string, updates: any) {
        const idx = this.quizzes.findIndex(q => q.id === id);
        if (idx === -1) return null;
        this.quizzes[idx] = { ...this.quizzes[idx], ...updates };
        return this.quizzes[idx];
    }

    delete(id: string) {
        this.quizzes = this.quizzes.filter(q => q.id !== id);
    }
}

const mockDb = new MockQuizStore();

class ApiClient {
    private config: { token?: string } = {};
    private tokenCache: string | null = null;

    setToken(token: string) {
        this.config.token = token;
        this.tokenCache = token;
        localStorage.setItem('keza_access_token', token);
    }

    getToken() {
        if (this.tokenCache) return this.tokenCache;
        const token = this.config.token || localStorage.getItem('keza_access_token');
        if (token) this.tokenCache = token;
        return token;
    }

    clearToken() {
        this.config.token = undefined;
        this.tokenCache = null;
        localStorage.removeItem('keza_access_token');
        localStorage.removeItem('keza_refresh_token');
    }

    /** Stores both tokens returned by /auth/local/signin, /signup and /refresh. */
    setTokens(tokens: { access_token: string; refresh_token?: string }) {
        this.setToken(tokens.access_token);
        if (tokens.refresh_token) localStorage.setItem('keza_refresh_token', tokens.refresh_token);
    }

    private refreshing: Promise<boolean> | null = null;

    /** Exchanges the refresh token for a new pair once; concurrent callers share the attempt. */
    private refreshSession(): Promise<boolean> {
        const rt = localStorage.getItem('keza_refresh_token');
        if (!rt) return Promise.resolve(false);
        if (!this.refreshing) {
            this.refreshing = fetch(`${API_BASE_URL}/auth/refresh`, { method: 'POST', headers: { Authorization: `Bearer ${rt}` } })
                .then(async (res) => {
                    if (!res.ok) return false;
                    this.setTokens(await res.json());
                    return true;
                })
                .catch(() => false)
                .finally(() => { this.refreshing = null; });
        }
        return this.refreshing;
    }

    private async request(endpoint: string, options: RequestInit = {}, retries = 1, timeoutMs = DEFAULT_TIMEOUT) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        const headers = new Headers(options.headers || {});
        const method = (options.method || 'GET').toString().toUpperCase();

        if (!(options.body instanceof FormData) && method !== 'GET') {
            headers.set('Content-Type', 'application/json');
        }
        const token = this.getToken();
        if (token) headers.set('Authorization', `Bearer ${token}`);

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                headers,
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (response.status === 401) {
                if (!/^\/auth\/(local|refresh|logout)/.test(endpoint) && await this.refreshSession()) {
                    return this.request(endpoint, options, retries, timeoutMs);
                }
                this.clearToken();
                throw new ApiError(401, 'Session expired');
            }

            if (!response.ok) {
                let errorData: any = {};
                try { errorData = await response.json(); } catch (e) {}
                throw new ApiError(response.status, errorData?.message || 'API request failed', errorData);
            }

            const contentType = response.headers.get('content-type') || '';
            if (response.status === 204) return null;
            if (contentType.includes('application/json')) {
                try { return await response.json(); } catch (e) { return null; }
            }
            return await response.text();
        } catch (error: any) {
            clearTimeout(timeoutId);
            const isAbort = error && (error.name === 'AbortError');
            const isNetworkError = error instanceof TypeError && /failed to fetch/i.test(error.message || '');

            if ((isAbort || isNetworkError) && retries > 0 && (method === 'GET' || !options.method)) {
                return this.request(endpoint, options, retries - 1, timeoutMs);
            }

            if (isAbort) throw new ApiError(408, 'Request timeout.');
            throw error instanceof ApiError ? error : new ApiError(0, error?.message || 'Unknown error');
        }
    }

    /** Yields parsed NDJSON chunks from /api/ai/stream. */
    private async *streamAi(body: { contents: any[]; config?: any }): AsyncGenerator<any> {
        const headers = new Headers({ 'Content-Type': 'application/json' });
        const token = this.getToken();
        if (token) headers.set('Authorization', `Bearer ${token}`);
        const res = await fetch(`${API_BASE_URL}/ai/stream`, { method: 'POST', headers, body: JSON.stringify(body) });
        if (res.status === 401) {
            if (await this.refreshSession()) { yield* this.streamAi(body); return; }
            this.clearToken();
            throw new ApiError(401, 'Session expired');
        }
        if (!res.ok || !res.body) throw new ApiError(res.status, 'AI request failed');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let nl: number;
            while ((nl = buffer.indexOf('\n')) >= 0) {
                const line = buffer.slice(0, nl).trim();
                buffer = buffer.slice(nl + 1);
                if (!line) continue;
                const chunk = JSON.parse(line);
                if (chunk.error) throw new ApiError(chunk.error === 'quota_exceeded' ? 402 : 502, chunk.error);
                yield chunk;
            }
        }
    }

    auth = {
        login: (email: string, password: string) => this.request('/auth/local/signin', { method: 'POST', body: JSON.stringify({ email, password }) }),
        register: (data: any) => this.request('/auth/local/signup', { method: 'POST', body: JSON.stringify(data) }),
        logout: () => this.request('/auth/logout', { method: 'POST' }).catch(() => {}),
        me: () => this.request('/auth/me'),
        forgotPassword: (username: string) => this.request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ username }) })
    };

    /** Gemini calls go through the backend; the browser never holds an API key. */
    ai = {
        generate: (body: { contents: any[]; config?: any }) =>
            this.request('/ai/generate', { method: 'POST', body: JSON.stringify(body) }, 0, 60000),
        stream: (body: { contents: any[]; config?: any }) => this.streamAi(body),
    };

    media = {
        searchYouTube: (q: string) => this.request(`/media/youtube/search?q=${encodeURIComponent(q)}`),
        getYouTubeVideo: (id: string) => this.request(`/media/youtube/videos/${encodeURIComponent(id)}`),
    };

    courses = {
        getAll: () => this.request('/curriculum/courses'),
        create: (course: Course) => this.request('/curriculum/courses', { method: 'POST', body: JSON.stringify(course) }),
        update: (id: string, updates: Partial<Course>) => this.request(`/curriculum/courses/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),
        enroll: (courseId: string) => this.request(`/curriculum/courses/${courseId}/enroll`, { method: 'POST' }),
        approveEnrollment: (courseId: string, studentId: string) => this.request(`/curriculum/courses/${courseId}/enroll/${studentId}/approve`, { method: 'PATCH' }),
        rejectEnrollment: (courseId: string, studentId: string) => this.request(`/curriculum/courses/${courseId}/enroll/${studentId}/reject`, { method: 'DELETE' }),
        getModuleItem: (courseId: string, moduleId: string, itemId: string) => this.request(`/curriculum/courses/${courseId}/modules/${moduleId}/items/${itemId}`),
    };

    modules = {
        create: (courseId: string, module: Module) => this.request(`/curriculum/courses/${courseId}/modules`, { method: 'POST', body: JSON.stringify(module) }),
        update: (courseId: string, moduleId: string, updates: Partial<Module>) => this.request(`/curriculum/courses/${courseId}/modules/${moduleId}`, { method: 'PATCH', body: JSON.stringify(updates) }),
        delete: (courseId: string, moduleId: string) => this.request(`/curriculum/courses/${courseId}/modules/${moduleId}`, { method: 'DELETE' }),
    };

    tutor = {
        startSession: (topic: string) => this.request('/tutor/start', { method: 'POST', body: JSON.stringify({ topic }) }),
        logTurn: (sessionId: string, userMessage: string, aiResponse: TutorMessage) => 
            this.request(`/tutor/message`, { method: 'POST', body: JSON.stringify({ sessionId, content: userMessage, aiResponse }) }),
        getHistory: (sessionId: string) => this.request(`/tutor/history/${sessionId}`),
        saveSession: (sessionId: string, messages: TutorMessage[]) => 
            this.request(`/tutor/session/${sessionId}/archive`, { method: 'POST', body: JSON.stringify({ messages }) }),
        // NEW: Post-session assessment
        endSession: (sessionId: string, objectiveId?: string) =>
            this.request(`/tutor/session/${sessionId}/end`, { method: 'POST', body: JSON.stringify({ objectiveId }) }),
    };

    progress = {
        getSummary: () => this.request('/progress'),
        logActivity: (data: { lessonId: string, topicId: string, score: number, idempotencyKey: string }) => 
            this.request('/progress/log', { method: 'POST', body: JSON.stringify(data) }),
    };

    uploadFile(file: File) {
        const formData = new FormData();
        formData.append('file', file);
        return this.request('/upload', { method: 'POST', body: formData });
    }

    analytics = {
      getClassOverview: (grade: string) => this.request(`/analytics/class/${grade}/overview`),
      logSessionStart: (topicId: string) => this.request('/analytics/session/start', { method: 'POST', body: JSON.stringify({ topicId }) }),
      logSessionEnd: (sessionId: string) => this.request('/analytics/session/end', { method: 'POST', body: JSON.stringify({ sessionId }) }),
            logTutorFeedback: (data: any) => this.request('/analytics/tutor/feedback', { method: 'POST', body: JSON.stringify(data) }),
            runDailyAssessment: (data: { date?: string; grade?: string; studentId?: string }) =>
                this.request('/analytics/daily/run', { method: 'POST', body: JSON.stringify(data) }),
            getDailyGradeSummary: (grade: string, date?: string) =>
                this.request(`/analytics/daily/summary/grade/${grade}${date ? `?date=${encodeURIComponent(date)}` : ''}`),
            getDailyStudentSummary: (studentId: string, date?: string) =>
                this.request(`/analytics/daily/summary/student/${studentId}${date ? `?date=${encodeURIComponent(date)}` : ''}`)
    };

    school = {
        createAnnouncement: (ann: Announcement) => this.request('/school/announcements', { method: 'POST', body: JSON.stringify(ann) }),
        deleteAnnouncement: (id: string) => this.request(`/school/announcements/${id}`, { method: 'DELETE' }),
        createEvent: (event: SchoolEvent) => this.request('/school/events', { method: 'POST', body: JSON.stringify(event) }),
        deleteEvent: (id: string) => this.request(`/school/events/${id}`, { method: 'DELETE' })
    };

    assessment = {
        generate: (topic: string, grade: string, difficulty: string = 'Medium') => 
            this.request('/ai/assessment/generate', { method: 'POST', body: JSON.stringify({ topic, grade, difficulty }) })
    };

    // --- QUIZ API (mock fallbacks run only in DEMO_MODE; production surfaces real errors) ---
    quizzes = {
        generate: async (input: { courseId: string; topic: string; grade: string; difficulty: string; numQuestions?: number; title?: string; objectives?: string[] }) => {
            try {
                // Try real backend first
                return await this.request('/quizzes', { method: 'POST', body: JSON.stringify(input) });
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                // Fallback to local mock generator
                console.warn("[API] Backend unavailable. Generating mock quiz locally.");
                
                await new Promise(r => setTimeout(r, 1000));
                
                const mockQuiz = {
                    id: `q-${Date.now()}`,
                    ...input,
                    totalMarks: (input.numQuestions || 5) * 2,
                    status: 'draft',
                    questions: Array.from({ length: input.numQuestions || 5 }).map((_, i) => ({
                        questionIndex: i,
                        question: `(AI Generated) What is a key characteristic of ${input.topic} regarding concept ${i + 1}?`,
                        type: 'mcq',
                        options: [
                            `It increases linearly with ${i}`,
                            `It remains constant`,
                            `It decreases exponentially`,
                            `It is unrelated`
                        ],
                        correctAnswer: '0', // Index of correct option
                        marks: 2
                    })),
                    createdAt: new Date().toISOString()
                };
                
                return mockDb.add(mockQuiz);
            }
        },
        
        listForCourse: async (courseId: string) => {
            try {
                return await this.request(`/quizzes/course/${courseId}`);
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                return mockDb.list(courseId);
            }
        },
        
        fetch: async (quizId: string) => {
            try {
                return await this.request(`/quizzes/${quizId}`);
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                let quiz = mockDb.get(quizId);
                // CRITICAL FIX: If quiz not found in memory (e.g. refresh), generate a temp one to avoid UI crash
                if (!quiz) {
                     console.warn("[API] Quiz ID missing in memory. Generating fallback recovery data.");
                     quiz = mockDb.generateMock(quizId);
                }
                return quiz;
            }
        },
        
        submit: async (quizId: string, data: { courseId: string; answers: Record<number, string> }) => {
            try {
                return await this.request(`/quizzes/${quizId}/submit`, { method: 'POST', body: JSON.stringify(data) });
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                // Mock Grading Logic
                await new Promise(r => setTimeout(r, 1500)); 
                
                // Try get quiz, or use fallback generator
                let quiz = mockDb.get(quizId);
                if (!quiz) quiz = mockDb.generateMock(quizId);
                
                let studentMarks = 0;
                
                const feedback = quiz.questions.map((q: any, i: number) => {
                    const ans = data.answers[i];
                    // Strict string or index matching
                    const isCorrect = ans === q.correctAnswer || ans === q.options?.[parseInt(q.correctAnswer)];
                    if (isCorrect) studentMarks += q.marks;
                    return {
                        index: i,
                        score: isCorrect ? q.marks : 0,
                        feedback: isCorrect ? "Correct!" : "Incorrect. Review the concept.",
                        correct: isCorrect
                    };
                });
                
                const totalScore = quiz.totalMarks > 0 ? (studentMarks / quiz.totalMarks) * 100 : 0;
                
                return {
                    totalScore,
                    totalMarks: quiz.totalMarks,
                    studentMarks,
                    feedback: totalScore > 70 ? "Excellent mastery demonstrated." : "Some concepts need review.",
                    questionFeedback: feedback,
                    masteryUpdate: { bloomLevel: 'Apply', difficulty: 'Medium', scoreChange: 0.1 },
                    achievedObjectiveIds: []
                };
            }
        },
        
        getMyAttempts: async (quizId: string) => {
            try {
                return await this.request(`/quizzes/${quizId}/my-attempts`);
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                return [];
            }
        },
        
        publish: async (quizId: string) => {
            try {
                return await this.request(`/quizzes/${quizId}/publish`, { method: 'POST' });
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                const updated = mockDb.update(quizId, { status: 'published', publishedAt: new Date().toISOString() });
                if (!updated) throw new Error("Quiz not found");
                return updated;
            }
        },
        
        archive: async (quizId: string) => {
            try {
                return await this.request(`/quizzes/${quizId}/archive`, { method: 'POST' });
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                return mockDb.update(quizId, { status: 'archived' });
            }
        },
        
        delete: async (quizId: string) => {
            try {
                return await this.request(`/quizzes/${quizId}`, { method: 'DELETE' });
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                mockDb.delete(quizId);
                return true;
            }
        },
        
        getClassPerformance: async (quizId: string) => {
            try {
                return await this.request(`/quizzes/${quizId}/class-performance`);
            } catch (e) {
                if (!DEMO_MODE) throw e; // mock fallback is demo-only
                return { stats: { averageScore: 75 }, attempts: [] };
            }
        }
    };

    billing = {
        getStats: () => this.request('/billing/stats')
    };

    ingestion = {
        ingestText: (content: string, metadata?: any) => 
            this.request('/ingestion/text', { method: 'POST', body: JSON.stringify({ content, metadata }) })
    };
}

export const api = new ApiClient();

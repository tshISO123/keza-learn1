# Changes

This file has two parts. Part 1 (branch `interview-readme`) changed documentation only. Part 2 (branch `production-hardening`) changed the code. Evidence for both is in `verification.md`.

# Part 1: claims removed or relabelled

All Part 1 changes are on branch `interview-readme`. Document text was not deleted from moved files. Each moved file gained a banner at the top, and the original content follows unchanged. Evidence for every "why" below is in `verification.md`.

## README.md (rewritten)

| Old claim | Action | Why |
| --- | --- | --- |
| "Offline-first … Progressive Web App designed to democratize high-quality education in South Africa" | Replaced with "learning web app prototype" | It has no deployment or users. "Offline-first" overstated an offline action queue. |
| "React 18 + Vite" | Corrected to React 19, Vite 7 | `package.json` |
| "Tailwind CSS + Custom Design System", "KaTeX" | Kept, noted as loaded from CDN | `index.html` |
| "Conversational RAG … curriculum-specific context" | Kept, described as chunk + embed + pgvector search, and flagged that the table/migration is missing | Code exists. The schema does not. |
| Python maths pipeline (implied by project description) | Stated as **not implemented** | Service returns a mock. `pipeline.py` is corrupted, `keza_theme.py` empty. |
| "Study Groups: real-time peer-to-peer whiteboarding and chat" | Kept, corrected to "relayed through the server" | `StudyGroup.tsx` plus the gateway's `peerMessage` and `broadcastState` handlers. Messages go through the Socket.io server, so the feature is not peer-to-peer. |
| "Live Classroom: teachers can broadcast lesson content to student devices" | Removed | No teacher-to-class broadcast feature was found in code. |
| "Parent: home study plans and child progress oversight" | Narrowed to "links a child and requests a Gemini-written progress report" | `components/parent/ParentDashboard.tsx` does this. A "home study plan" feature was not found. |
| "Teacher: AI Lesson Planner, Automated Assessment Grading, Class Heatmaps" | Narrowed to quiz management and AI marking | Quiz grading code verified. Lesson planner not traced. |
| "Edge Caching … zero-latency access" | Removed | A marketing phrase with no measurement |
| "Defensive AI: … prevent LLM hallucinations from crashing the UI" | Removed | `safeAiParse` validates JSON. It does not prevent hallucinations. |
| "Built for the Google Gemini Developer Competition" | Removed | No evidence in repo |
| `npm install` then `npm run dev` | Replaced with `npm install --legacy-peer-deps` | Plain install fails (ERESOLVE) |
| Example `DATABASE_URL` with a sample password | Replaced with `USER:PASSWORD` placeholders | Avoids anything that looks like a credential |
| (no test section) | Added real results: 18/18 front end, 5 pass / 3 fail / 1 load error back end, e2e not run, tsc fails | From commands run |

## Moved to `docs/planning/` with a "PROPOSAL / PLANNING" banner

`ARCHITECTURE_PROPOSAL.md`, `SCALING_STRATEGY.md`, `SCALING_TO_10K_USERS.md`, `SCALING_TO_1M_USERS.md`, `MULTI_AGENT_ARCHITECTURE.md`, `CACHE_STRATEGY.md`, `DB_ARCHITECTURE.md`, `DATA_MODEL.md`, `DEPLOYMENT_CHECKLIST.md`, `MVP_ASSESSMENT.md`

User-count claims these contained (now labelled as unsupported estimates):
- `SCALING_STRATEGY.md`: "support 100,000+ concurrent users"; "Current Status: Ready for Vertical Scaling"
- `SCALING_TO_10K_USERS.md`: "YES, very achievable"; "from current 1,000 users"
- `SCALING_TO_1M_USERS.md`: "What Works Now (1,000 users)"; "~100-500 concurrent users"; "10,000-20,000 concurrent users with current hardware"
- `MVP_ASSESSMENT.md`: "Rating: 9/10"; "Designed for 10k+ users"; "Ready for 10k users"
- `DEPLOYMENT_CHECKLIST.md`: "Status: READY FOR STAGING DEPLOYMENT"; cost figures for "100 teachers, 1000 students"
- `DB_ARCHITECTURE.md`: says PostgreSQL "via Supabase". The repo has no Supabase code (design only).

Why: the repository has no load test or benchmark, and the "current 1,000 users" figure has no source.

## Moved to `docs/simulated/` with a "SIMULATED, NOT REAL" banner

- `SIMULATED_TEST_RESULTS.md`: claimed 39 tests, 36 passed, 92.3% pass rate, "Launch Ready? YES - GO", "80% savings verified". None of these tests were executed.
- `SIMULATED_TEST_DATA.md`: an imagined database state, labelled as fictional test data

## Moved to `docs/testing/` with a "MANUAL TEST PLAN, no recorded results" banner

`E2E_TESTING_GUIDE.md`, `E2E_TESTING_CHECKLIST.md`, `QUICK_TEST_REFERENCE.md`, `GRAPHING_LAB_QUICK_TEST.md`, `QUICK_INTERSECTION_TEST.md`

`README_TESTING.md` was also moved there, with a status correction: it says 10 testing documents were delivered, but 7 of them (`TESTING_TROUBLESHOOTING.md`, `TESTING_READY_SUMMARY.md`, `TESTING_VISUAL_GUIDE.md`, `TESTING_RESOURCES_INDEX.md`, `TESTING_SUITE_COMPLETE.md`, `TESTING_MANIFEST.md`, `TESTING_COMPLETE_SUMMARY.md`) do not exist.

## Banners added in place (root)

- `IMPLEMENTATION_VERIFICATION.md`: it says "actively running in production code" and "100% implemented and actively running". The banner says this means "present in source code" and that there is no production deployment.
- `QUIZ_IMPLEMENTATION_GUIDE.md`: "reduces API token usage by 90%+" and "SAVINGS: 66%" are labelled as unmeasured estimates.
- `DOCS_STRUCTURE.md`: "Can we scale to 10k users? … (Yes ✅)" changed to "a proposal only: no load test has been run, so the answer is unknown". A banner notes that files it lists are missing or moved.

## Not changed in Part 1 (flagged then, fixed in Part 2)

- `docker-compose.yml`: hard-coded placeholder DB password and JWT secrets
- `vite.config.ts`: exposes `API_KEY` to the browser
- `QUICK_TEST_REFERENCE.md`: still lists test-account logins (`.test` domain)
- Code, tests, `package.json` and lockfile were not modified.

# Part 2: production hardening (code)

All Part 2 changes are on branch `production-hardening`. The first commit, `ccb29a1`, is the owner's own uncommitted local work, brought in unchanged: the full Prisma schema and a tenant utility. Everything after it is listed here.

## Security

| Problem found | Change |
| --- | --- |
| The Gemini API key was injected into the browser bundle (`vite.config.ts`), and the browser called Gemini directly | New server-side AI proxy (`backend/src/ai/ai-proxy.*`): authenticated, rate limited, model fixed on the server, input validated, quota checked, usage recorded. The browser provider now calls `/api/ai/*`. `API_KEY` was removed from the Vite config. |
| The browser bundle still contained the Gemini SDK (for one enum) | Local `Type` constant (`core/ai/schemaType.ts`), type-only imports, and two unused SDK helpers deleted. The SDK is gone from the bundle (main chunk 536 kB to 473 kB). |
| The model could ask the client to run any tool, with any arguments | The proxy rejects tools the request did not declare and arguments containing `<script`, `javascript:` or `on…=` handlers. |
| KaTeX rendered with `trust: true` | `trust: false` |
| YouTube key used in the browser | `/api/media/youtube/*` proxy with `safeSearch: strict` |
| Password `password` signed in as any mock user, even in production builds | Mock logins exist only in demo mode, which a production build cannot enable |
| Registration was local only, and every real login was treated as a STUDENT | Registration calls the API. After login the client reads the real profile from the new `GET /auth/me`. |
| Anyone could sign up as ADMIN | `role` restricted to STUDENT, PARENT, TEACHER and HEADMASTER, checked in both the DTO and the service |
| Weak passwords accepted | New passwords need 10 to 128 characters |
| Sign-up logged email addresses | Removed |
| Access tokens were never refreshed | The client refreshes once on a 401 (shared promise, no stampede) and signs out cleanly if the refresh fails |
| Hard-coded DB password and JWT secrets in `docker-compose.yml` | Values come from `.env`. Compose refuses to start without them. `.env.example` added. |
| The API booted with placeholder or missing secrets | `validateEnv()`: required values, minimum secret length (32 in production), placeholders rejected, the two JWT secrets must differ |
| CORS open to every origin | Allowlist from `CORS_ORIGINS`. Other origins get no CORS headers. |
| `$queryRawUnsafe` / `$executeRawUnsafe` | Tagged `$queryRaw` / `$executeRaw` everywhere (bound parameters), with a test proving hostile input never reaches the SQL text |
| Quiz API invented fake results when the back end failed | Fallbacks only in demo mode. Otherwise the error reaches the UI. |
| Stores seeded with mock students for every user | Demo mode only |
| 68 npm audit findings (4 critical) | 10 remain (1 critical, dev-only). Production dependencies have 0 critical. Details in `verification.md`. |

## Making it run

| Problem found | Change |
| --- | --- |
| `npm install` failed without `--legacy-peer-deps`, and `npm ci` failed | framer-motion 12, lucide-react 0.560 and react-window 1.8.11. Removed unused packages and fake dependencies (`child_process`, `crypto`, `path`, `util`, `buffer`). Lockfile regenerated. |
| Tailwind and KaTeX loaded from CDNs, plus an import map | Bundled from npm with `tailwind.config.js` and `postcss.config.js` |
| `tsc` failed (truncated duplicate `core/hooks/`) | Deleted the stale `core/hooks/`, `backend/core/` and `backend/data/` copies and the broken, unused `TutorReviewInterface.tsx`. Fixed the remaining type errors by implementing what the code expected: `assignIntervention`, `purchaseItem`, `renderExponentPreview` and missing `BoardPayload` fields. |
| Browser-only agents lived under `backend/src/tutor/agents` | Moved to `agents/` (they import front-end code and run in the browser) |
| No migrations, and no `Memory` table for the vector store | One initial migration: `CREATE EXTENSION vector`, all 24 tables (including a new `Memory` model) and HNSW indexes. Vectors fixed at 768 dimensions to match the embedding model. |
| Seed did not match the schema | Seed rewritten. It refuses to run in production, needs `SEED_DEMO_PASSWORD`, and uses generic demo names (no real people). |
| **The API could not start**: 4 dependency-injection errors and a missing Socket.io driver | Imported `AiModule` and `MemoryModule` where needed, exported `VectorStoreService`, and added `@nestjs/platform-socket.io`. Found by actually booting it. |
| `PrismaService` logged "connected" without connecting | Real `SELECT 1` with retries |
| The API hung forever at startup if Redis was down | Daily-job scheduling no longer blocks startup. Readiness reports Redis. |
| Python maths pipeline: the service returned a hard-coded mock, `pipeline.py` was corrupted and `keza_theme.py` was empty | New standard-library `pipeline.py` (roots, turning point, axis, intercepts, SVG), called with `execFile`. Validated DTO. Empty file removed. |
| No way to build or start the API | `build:api`, `start:api`, `db:*`, `typecheck`, `test:py` and `check` scripts. Multi-stage `Dockerfile` (non-root, Python, health check). `.dockerignore`. |
| Health endpoint only said "ok" | `/api/health` (liveness) and `/api/health/ready` (database, pgvector and Redis, each with a timeout) |
| AI upstream errors returned a generic 500 | 502 with a generic message. Details go to the server log only. |
| Quiz cache matched on topic only, and a placeholder 384-zero vector was written | Matches on grade, difficulty and similarity. Writes real embeddings via SQL. |
| `endSession` returned a fake "assessment completed" | Marks the session `ended`, owner only |
| Live voice was a stub that looked like it worked | Reports "Live voice is not available yet." |
| Dashboard said "All Topics Mastered – Great job!" to a learner with no data | Shows "No Progress Yet" until there is mastery data |
| CI: none | `.github/workflows/ci.yml` (typecheck, tests, migrations against pgvector, builds, audit). Local only, not pushed. |

## Tests

| Before | After |
| --- | --- |
| `npm test`: 5 files, 18 tests. The back-end specs were excluded, and 3 of 4 were broken. | `npm test`: **13 files, 51 tests**, including back-end, agent and schema tests. Python: **9 tests**. |
| No end-to-end run | API end-to-end script: **28 of 28 checks** against a real PostgreSQL engine. Browser sign-in checked. |

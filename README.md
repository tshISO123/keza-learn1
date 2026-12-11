# Keza Learn

An AI-assisted learning web app for South African school maths. It has a React front end with student, teacher, headmaster and parent views, and a NestJS back end that uses Google Gemini to tutor, generate quizzes and mark them.

**Status: prototype, hardened for production but never deployed.** It has no real users and has never run on a public server. On branch `production-hardening`, the build, typecheck and unit tests pass, the database migrates from scratch, and the API boots and passes a 28-check end-to-end run against a real PostgreSQL engine. What was verified, how, and what was not, is in [`verification.md`](verification.md). How AI was used to get here is in [`docs/HOW_I_USED_AI.md`](docs/HOW_I_USED_AI.md).

## What is in the code

| Area | What exists | Where |
| --- | --- | --- |
| AI tutor | Multi-agent tutor (router, pedagogical, misconception detector, assessment, canvas and lab agents) coordinated by an orchestrator. The agents run in the browser, but **every model call goes through the server-side AI proxy**. The browser never holds a Gemini key, and the Gemini SDK is not in the browser bundle. | `agents/`, `backend/src/ai/ai-proxy.*`, `services/ai/providers/gemini.provider.ts` |
| AI proxy | `POST /api/ai/generate` and `POST /api/ai/stream` (NDJSON). Authenticated, rate limited (30/min), model fixed server-side, input validated, school AI quota enforced, usage recorded. Tool calls from the model are accepted only for tools the request declared, and arguments carrying script or event-handler markup are rejected. Upstream failures become a 502 without leaking details. | `backend/src/ai/` |
| Quizzes | Teachers create, publish, archive and duplicate quizzes. Students submit attempts. Gemini generates questions and marks answers. Generated quizzes are cached and reused for the same grade, difficulty and a similar topic (pgvector cosine similarity). | `backend/src/assessment/`, `backend/src/ai/ai.service.ts` |
| Retrieval (RAG) | Documents are chunked, embedded (768 dimensions) and stored in `Memory.vector`. Search uses pgvector `<=>` with an HNSW index. All raw SQL uses tagged templates (bound parameters). | `backend/src/memory/`, `backend/src/ingestion/` |
| Maths pipeline | `POST /api/math/quadratic` runs a standard-library Python script. It returns roots (real or complex), the turning point, the axis of symmetry, intercepts and an SVG plot. It is called with `execFile` (no shell), with validated input and a 5-second timeout. | `backend/src/math/` |
| Auth | Sign-up and sign-in, argon2 hashing, JWT access (15 min) and refresh (7 days) tokens, refresh on the client, and `GET /auth/me` so the client gets the real role. ADMIN cannot be self-assigned. New passwords need 10 or more characters. Sign-in is limited to 5 per minute and sign-up to 3 per minute per IP. | `backend/src/auth/`, `services/api.ts`, `services/stores/authStore.ts` |
| Config and ops | The environment is validated at startup: the API refuses to boot with missing or placeholder secrets. CORS allowlist. `/api/health` (liveness) and `/api/health/ready` (PostgreSQL with pgvector, and Redis). Graceful shutdown. | `backend/src/config/env.ts`, `backend/src/main.ts`, `backend/src/health/` |
| Real-time | Socket.io gateway for tutor sessions and study groups (chat and a shared whiteboard, relayed through the server). | `backend/src/tutor/tutor.gateway.ts`, `components/student/StudyGroup.tsx` |
| Graphing lab | Function plotting with critical-point and intersection detection. | `core/math/criticalPoints.ts`, `components/student/GraphingTutor.tsx` |
| Dashboards | Student, teacher, headmaster and parent views. | `components/` |
| Background jobs | BullMQ (Redis) queue for analytics and a daily assessment job. | `backend/src/queue/`, `backend/src/analytics/` |

**Demo mode.** Sample students, mock logins and offline quiz fallbacks exist for local demos only. They switch on only when `VITE_DEMO_MODE=true` **and** the build is not a production build. In that case the app shows a "Demo mode: sample data, not real students" badge.

## Stack

- **Front end:** React 19, Vite 7, Zustand, Framer Motion 12, Recharts. Tailwind CSS 3 and KaTeX are bundled from npm, with no CDN scripts.
- **Back end:** NestJS 11, Prisma 7 (`prisma-client` generator with `@prisma/adapter-pg`), PostgreSQL with pgvector, Socket.io, BullMQ with Redis, and Python 3 for the maths pipeline.
- **AI:** Google Gemini via `@google/genai`, on the server only: `gemini-3-flash-preview` for chat and `gemini-embedding-001` at 768 dimensions for embeddings.
- **Tests:** Vitest (front end and back end), Python `unittest`, and Playwright (not run; see below).

Front-end and back-end dependencies share one root `package.json`.

## Running it locally

You need Node.js 20.19 or later (checked with 22.20.0), npm, Python 3.9 or later, and Docker Desktop for the database.

```bash
npm ci
cp .env.example .env        # then fill in every empty value (see the comments in the file)
```

### Everything in Docker (production-like)

```bash
docker compose up -d db redis
docker compose --profile tools run --rm migrate
docker compose up -d --build api      # http://localhost:3000 serves the web app and /api
```

The image runs as a non-root user, includes Python for the maths pipeline, and has a health check. Ports bind to `127.0.0.1` only. Compose refuses to start if `POSTGRES_PASSWORD`, `AT_SECRET`, `RT_SECRET` or `API_KEY` is unset. No secrets are hard-coded.

### API and web app on the host

```bash
docker compose up -d db redis            # or any PostgreSQL with pgvector, plus Redis
npm run db:migrate                       # applies backend/prisma/migrations
npm run db:seed                          # optional: demo school and 3 demo accounts (refused in production)
npm run build:api && npm run start:api   # API on :3000
npm run dev                              # web app on :5173 (Vite proxies /api to :3000)
```

### Scripts

| Script | What it does |
| --- | --- |
| `npm run typecheck` | `tsc` for the web app and the API |
| `npm test` | Vitest: front-end, agent and back-end unit tests, including one that runs the real Python pipeline |
| `npm run test:py` | Python unit tests for the maths pipeline |
| `npm run build` / `npm run build:api` | Production builds of the web app and the API |
| `npm run check` | Typecheck, tests and web build together |
| `npm run db:migrate` / `db:migrate:dev` / `db:seed` / `db:generate` | Prisma |

CI (`.github/workflows/ci.yml`) runs the typecheck, all tests, migrations against a fresh pgvector database, both builds and a dependency audit. It is committed locally and has not run on GitHub.

## Test results

All results come from commands logged in `verification.md`.

| Check | Result |
| --- | --- |
| `npm run typecheck` | **0 errors** (web and API) |
| `npm test` | **13 files, 51 tests passed** |
| `npm run test:py` | **9 tests passed** |
| `npm run build`, `npm run build:api` | **Succeed** |
| `prisma migrate deploy` on an empty database, then `prisma db seed` | **Succeed** on PGlite (PostgreSQL 19.0 compiled to WebAssembly, with pgvector 0.8.7) |
| End-to-end script against the running API | **28 of 28 checks passed** |
| Sign-in in a browser against the running API | **Works**, with no console errors |
| Playwright e2e (4 tests) | **Not run** |
| Load testing | **None.** No claim is made about how many users it supports. |

## Limitations

- **Never deployed.** "Production grade" here means the code, configuration and container are built for production and were checked locally. Nothing has run under real traffic.
- **The Docker path was not exercised.** Docker Desktop failed to start on the development machine. The database checks therefore ran on PGlite instead of the `pgvector/pgvector:pg16` image, and Redis was not running (the readiness check correctly reported it down). The Dockerfile and compose file have not been built or run.
- **No real AI output was checked.** A dummy Gemini key was used, so AI features were tested for wiring, auth, validation and failure handling, not for answer quality.
- **Tokens are stored in `localStorage`**, where an XSS bug could read them. Moving the refresh token to an `httpOnly` cookie is the next auth step.
- **No email verification or password reset.**
- **Several dashboards still lack back-end endpoints** and show empty states outside demo mode. Gamification coins exist only in the browser.
- **Live voice is disabled.** The client-side Gemini Live connection needed the API key in the browser. It now reports "not available" until it is rebuilt with server-issued short-lived tokens.
- **Offline (PWA) caching is not active**: `sw.js` exists but is never registered.
- **Some dependency advisories remain** (from `npm audit`). Production dependencies show 0 critical and 1 high: `zod` 3, where the fix is the breaking zod 4 upgrade. There are also moderate issues in `glob` and `minimatch` under `@google/genai`. Dev dependencies add one critical in `vitest` 4.0, which affects the Vitest UI and browser server (not used here). The vitest 4.1 upgrade triggers an npm 11 install bug and is left for later.
- **Privacy and POPIA work has not been done.** There is no consent capture, parental consent for minors, retention or deletion policy, or data export. These are required before any use with real learners.

## Documentation layout

- `docs/HOW_I_USED_AI.md`: how AI assistance was used to review and harden the app.
- `docs/planning/`: architecture, scaling and cost **proposals**. Their user-capacity and cost figures are estimates, not measurements.
- `docs/simulated/`: **simulated** test results and fictional data. No tests were run to produce them.
- `docs/testing/`: manual test plans, with no recorded results.
- `changes.md`: what changed and why. `interview-notes.md`: a short spoken summary.

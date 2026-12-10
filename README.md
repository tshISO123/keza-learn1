# Keza Learn

An AI-assisted learning web app prototype for South African school maths. It has a React front end with student, teacher, headmaster and parent views, and a NestJS back end that calls Google Gemini to tutor, generate quizzes and mark them.

**Status: prototype.** The repository has 2 commits. It has never been deployed to production and has no real users. The front end builds and its unit tests pass. The back end does not compile against the Prisma schema that is committed (details under [Limitations](#limitations-and-next-steps)). Every command and result behind this README is logged in [`verification.md`](verification.md).

## What is in the code

Each item below points to the code it describes.

| Area | What exists | Where |
| --- | --- | --- |
| AI tutor | A multi-agent tutor: router, pedagogical, misconception-detector, assessment, canvas and lab agents, coordinated by an orchestrator. Calls Gemini through `@google/genai`. | `backend/src/tutor/agents/`, `backend/src/tutor/` |
| Quizzes | Teachers create, publish, archive and duplicate quizzes. Students submit attempts. Gemini generates questions and marks answers. Generated quizzes are cached and reused for similar topics. | `backend/src/assessment/` |
| Curriculum retrieval (RAG) | Documents are split into 1,000-character chunks, embedded with Gemini and stored as vectors. Search uses the pgvector cosine-distance operator `<=>` in raw SQL. | `backend/src/ingestion/`, `backend/src/memory/vector-store.service.ts`, `backend/src/ai/ai.service.ts` |
| Auth | Sign-up and sign-in, argon2 password hashing, JWT access and refresh tokens, role guard. | `backend/src/auth/`, `backend/src/common/guards/` |
| Rate limiting | NestJS throttler plus a custom rate-limit middleware. | `backend/src/app.module.ts`, `backend/src/common/middleware/` |
| Real-time | Socket.io gateway for tutor sessions and student study groups. Study groups have room-based chat and a shared whiteboard, both relayed through the server. | `backend/src/tutor/tutor.gateway.ts`, `services/socket.ts`, `components/student/StudyGroup.tsx` |
| Offline queue | Client actions are queued in persisted storage and replayed when the browser comes back online. | `services/sync.ts` |
| Graphing lab | Function plotting with critical-point and intersection detection. | `core/math/criticalPoints.ts`, `components/student/GraphingTutor.tsx` |
| Dashboards | Student, teacher, headmaster and parent React views. The parent view links a child and requests a Gemini-written progress report from the browser. | `components/student/`, `components/teacher/`, `components/headmaster/`, `components/parent/ParentDashboard.tsx` |
| Voice | Client-side Gemini Live connection (`connectLive`). | `services/ai/providers/gemini.provider.ts` |
| Background jobs | BullMQ queue (Redis) for analytics processing. | `backend/src/queue/` |

**Python maths pipeline: not implemented.** `backend/src/math/math.service.ts` returns a hard-coded mock result, and the call to Python is commented out. `backend/src/math/pipeline.py` contains 115 bytes of unreadable characters, and `keza_theme.py` is empty.

## Stack

- **Front end:** React 19, Vite 7, Zustand, Framer Motion, Recharts. Tailwind CSS and KaTeX are loaded from a CDN in `index.html`.
- **Back end:** NestJS 11, Prisma client 7 with PostgreSQL, pgvector (raw SQL), Socket.io, BullMQ with Redis, AWS S3 SDK for uploads.
- **AI:** Google Gemini via `@google/genai`. The model used in code is `gemini-3-flash-preview`.
- **Tests:** Vitest (unit) and Playwright (end-to-end).

Front-end and back-end dependencies share one root `package.json`. There is no `backend/package.json`.

## Running it

Requires Node.js. These commands were checked with Node 22.20.0 and npm 11.4.2.

```bash
npm install --legacy-peer-deps
```

The flag is required. `npm ci` fails because `package-lock.json` is out of sync with `package.json`. A plain `npm install` fails on a peer-dependency conflict: `framer-motion@11.0.8` expects React 18, and the project uses React 19.

Create a `.env` file in the repo root. Both `.env` and `.env.local` are git-ignored.

```env
API_KEY=your_gemini_api_key
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/kezadb
```

Start the front end:

```bash
npm run dev      # Vite dev server
npm run build    # production build (verified: succeeds)
```

**Back end:** `backend/src/main.ts` is a NestJS entry point listening on `PORT` (default 3000). The repository has no script to start it, and `docker-compose.yml` refers to a `backend/Dockerfile` that is not committed. The back end has not been started as part of this verification.

## Tests

```bash
npm test             # Vitest unit tests
npm run test:e2e     # Playwright (needs `npx playwright install` first)
```

Results from the run logged in `verification.md`:

| Suite | Result |
| --- | --- |
| `npm test`: 5 front-end test files | **18 / 18 tests passed** |
| 4 back-end test files (not picked up by `npm test`; run with a separate Vitest config) | **5 passed, 3 failed, 1 file failed to load** |
| Playwright e2e: 4 tests in 2 files | **Not run.** The required browser build was not installed locally. |
| `tsc --noEmit` | **Fails** with a syntax error in `core/hooks/useGraphingEngine.ts` (line 115) |

The repository has 11 test or spec files in total.

## Documentation layout

- `docs/planning/`: architecture, scaling and cost **proposals**. Their user-capacity and cost figures are estimates, not measurements.
- `docs/simulated/`: **simulated** test results and fictional test data. No tests were run to produce them.
- `docs/testing/`: manual test plans, with no recorded results.

## Limitations and next steps

**Not built**
- The Python maths pipeline. The service returns a mock result, and the script is corrupted or empty.
- The database schema. The committed `backend/prisma/schema.prisma` defines 2 models, but back-end code uses 24 (for example `user`, `quiz`, `tutorSession`). There are no migrations, and nothing creates the `Memory` vector table or enables the pgvector extension.
- A way to start the back end: no start script, and no committed Dockerfile.
- Any production deployment.

**Not tested**
- Back-end tests are excluded from `npm test`. Of those that exist, 3 fail and 1 file cannot load (`../ai/tools` is missing, `jest` is used under Vitest, and one test reads an in-memory store the service no longer has).
- The end-to-end tests have not been run.
- No load or performance testing has been done, so the app makes **no claim about how many users it supports**.
- The TypeScript typecheck does not pass.

**Not secured**
- `vite.config.ts` injects `API_KEY` into the browser bundle. Any built front end would expose the Gemini key to users. Gemini calls should go only through the back end.
- `docker-compose.yml` hard-codes a default database password and placeholder JWT secrets.
- `VectorStoreService.search` uses `$queryRawUnsafe`. Its values are passed as parameters, but it should move to tagged `$queryRaw`.
- CORS is enabled for all origins (`app.enableCors()` in `main.ts`).

**Privacy and POPIA: gaps.** The code has no consent capture, parental consent for minors, data-retention or deletion policy, data export, or anonymisation. Nothing in the repository implements POPIA requirements. Any use with real learners would need these first.

**Next steps**
1. Commit the full Prisma schema and migrations, including the pgvector extension and the `Memory` table.
2. Move every Gemini call behind the back end, and remove `API_KEY` from the Vite config.
3. Bring back-end tests into `npm test`, and fix the 3 failing or broken back-end test files and the syntax error.
4. Add a back-end start script and Dockerfile, and get CI running build plus tests.
5. Either implement the Python pipeline or remove it.
6. Design consent, retention and deletion handling before any pilot with learners.

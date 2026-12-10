# Interview notes: Keza Learn

## 60-second summary

Keza Learn is a prototype AI learning app for South African school maths. The front end is React and Vite, with separate views for students, teachers, headmasters and parents. The back end is NestJS with Prisma and PostgreSQL, and it uses Google Gemini for tutoring, quiz generation and marking. The tutor is split into specialised agents (a router, a pedagogy agent, a misconception detector and an assessor) under an orchestrator. For curriculum grounding, I chunk documents, embed them with Gemini and search them with pgvector cosine distance. Generated quizzes are cached by embedding similarity, so a similar topic reuses an existing quiz instead of making another AI call. It is a prototype, not a product: it has no deployment and no users. The front end builds and its 18 unit tests pass. The back end needs its full database schema committed before it will run.

## Five things I built (each traceable in code)

1. **A multi-agent tutor.** A router and orchestrator coordinate specialised Gemini agents for pedagogy, misconception detection, assessment and canvas drawing. (`backend/src/tutor/agents/`)
2. **Retrieval over curriculum content.** Documents are chunked, embedded with Gemini, stored as pgvector vectors and searched with the `<=>` cosine operator. Writes go through a serialised queue. (`backend/src/ingestion/`, `backend/src/memory/vector-store.service.ts`)
3. **A quiz system with AI marking and caching.** Teachers create, publish and duplicate quizzes. Students submit attempts and Gemini marks them. Similar topics reuse cached quizzes to save AI calls. (`backend/src/assessment/`, `backend/src/ai/ai.service.ts`)
4. **Auth and API protection.** argon2 password hashing, JWT access and refresh tokens with stored refresh-token hashes, role guards and rate limiting. (`backend/src/auth/`, `backend/src/common/`)
5. **Real-time and offline features on the client.** Socket.io study groups with shared whiteboard and chat, an offline action queue that replays when the browser reconnects, and a graphing lab that detects critical points and intersections. (`components/student/StudyGroup.tsx`, `services/sync.ts`, `core/math/criticalPoints.ts`)

## Three limitations I would name

1. **The back end doesn't run from the repository as committed.** The Prisma schema has 2 models, but the code uses 24, and there are no migrations or start script. Next I would commit the full schema and migrations, including the pgvector extension, then put the build and all tests in CI.
2. **Test coverage is thin and partly broken.** 18 front-end unit tests pass. The back-end specs are excluded from `npm test`, and 3 of those 4 files fail or don't load. The 4 end-to-end tests haven't been run, and I've done no load testing, so I make no claim about scale.
3. **Security and privacy aren't ready for real learners.** The Gemini key is injected into the browser bundle and should move behind the back end. The Python maths pipeline is a mock. There is no POPIA work at all: no consent, parental consent, retention or deletion.

Avoid saying in an interview: any user count, "production", "launch-ready", a pass rate from `docs/simulated/`, or cost-saving percentages from `docs/planning/`. None of those were measured.

# Interview notes: Keza Learn

## 60-second summary

Keza Learn is an AI learning app for South African school maths. The front end is React and Vite, with views for students, teachers, headmasters and parents. The back end is NestJS with Prisma and PostgreSQL, and it uses Google Gemini for tutoring, quiz generation and marking. The tutor is split into specialised agents (a router, a pedagogy agent, a misconception detector and an assessor), and every model call goes through a server-side proxy, so no API key ever reaches the browser. For curriculum grounding I embed documents and search them with pgvector. Generated quizzes are cached by similarity, so the same grade and topic reuse an existing quiz instead of a new AI call. It is not deployed and has no users. Working with an AI coding assistant (Claude Code), I took it from a prototype whose back end could not start to one where the database migrates from scratch, the API boots and passes a 28-check end-to-end run, and 51 unit tests pass.

## Five things in the code (each traceable)

1. **A multi-agent tutor behind a secure AI proxy.** The agents run in the browser, but the server holds the key, fixes the model, enforces each school's AI quota, and rejects tool calls the request didn't declare. (`agents/`, `backend/src/ai/ai-proxy.service.ts`)
2. **Retrieval with pgvector.** Documents are chunked, embedded at 768 dimensions and searched with cosine distance on an HNSW index. All raw SQL uses bound parameters. (`backend/src/memory/`, migration in `backend/prisma/migrations/`)
3. **A quiz system with AI marking and caching.** Teachers create, publish and duplicate quizzes. Students submit and Gemini marks them. Similar quizzes are reused to save AI calls. (`backend/src/assessment/`)
4. **Auth done properly.** argon2 hashing, short-lived access tokens with refresh, the role read from the server, no self-assigned ADMIN, and throttled sign-in. (`backend/src/auth/`, `services/api.ts`)
5. **A real maths pipeline.** A Python script computes roots, the turning point and an SVG plot. It is called without a shell, with validated input and a timeout. (`backend/src/math/`)

## A story worth telling: "it compiles" is not "it runs"

After the typecheck and unit tests passed, I had the assistant boot the API for real, which had never been done. It failed four times on dependency-injection errors (modules not importing what their services needed), then on a missing Socket.io driver. Then it hung forever when Redis was down. It also logged "connected to PostgreSQL" without ever connecting, because Prisma's `$connect()` is lazy with a driver adapter. None of those showed up in `tsc` or the unit tests. Each was fixed, the readiness check now reports the database and Redis honestly, and an end-to-end script passes 28 of 28. The lesson I took: AI-written or not, code isn't done until it has run.

## Three limitations I would name

1. **It has never been deployed or load tested.** I make no claim about how many users it supports. The Docker image and compose file are written but weren't built, because Docker Desktop wouldn't start on my machine. The database was verified on PGlite (a PostgreSQL engine compiled to WebAssembly) with pgvector instead.
2. **Auth still has gaps.** Tokens are in `localStorage`; I'd move the refresh token to an `httpOnly` cookie. There's no email verification or password reset, and only one session per user.
3. **Privacy and POPIA aren't done.** There's no consent capture, parental consent, retention or deletion. That has to come before any real learner uses it.

Avoid saying in an interview: any user count, "in production", "launch-ready", a pass rate from `docs/simulated/`, or cost-saving percentages from `docs/planning/`. None of those were measured. Be open that AI wrote much of the code and the fixes. Your part was setting the rules, making the decisions and checking the evidence; see `docs/HOW_I_USED_AI.md`.

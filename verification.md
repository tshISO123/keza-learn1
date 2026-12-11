# Verification log

This log has two parts. **Part 1** is the original audit of `main`, kept unchanged as a record of where the project started. **Part 2** covers the production-hardening work on branch `production-hardening`.

# Part 1: audit of `main` (before any code changes)

These commands were run on 2026-12-11 against commit `b02af55` ("Refine tutor objective locking"), the tip of `origin/main`. They ran in a clean git worktree on branch `interview-readme`, so the owner's uncommitted local changes were not included. Environment: Windows 11, Node v22.20.0, npm 11.4.2, Python 3.13.7, Git Bash.

## Repository facts

| Command | Result |
| --- | --- |
| `gh repo view tshISO123/keza-learn1 --json name,visibility,defaultBranchRef` | Public repo, default branch `main` |
| `git log --oneline --all` | 2 commits: `d85781e` Initial commit, `b02af55` Refine tutor objective locking |
| `git ls-files \| wc -l` | 325 tracked files |
| `git ls-files \| grep -E '\.(test\|spec)\.(ts\|tsx\|js)$'` | **11** test/spec files: 5 front-end, 4 back-end, 2 Playwright e2e. The brief estimated "about 24", which this count does not confirm. |

## Security (task D)

| Command | Result |
| --- | --- |
| `cat .gitignore` | Ignores `.env`, `.env.local`, `.env.*.local` |
| `git check-ignore -v .env .env.local backend/.env` | All three ignored by `.gitignore` lines 13–14 |
| `git ls-files \| grep -iE '\.env\|secret\|key\|cred\|\.pem'` | No matches. No env or key files are tracked. |
| `git grep -lIE '<patterns for Google API keys, sk- keys, live Stripe keys, postgres URLs with passwords, private keys, GitHub tokens, Slack tokens>' HEAD` | Matched `README.md` (old example URL with a placeholder password) and `docker-compose.yml` |
| `git log --all -p \| grep -cE 'AIza…\|sk_live_\|BEGIN … PRIVATE KEY'` | `0`. No Google API key, live Stripe key or private key in any commit. |

Findings:
- **`docker-compose.yml`** hard-codes a default Postgres password and placeholder JWT/AT/RT secrets. They look like development placeholders, not live credentials, but they are committed. Values are not reproduced here.
- `docs/testing/QUICK_TEST_REFERENCE.md` lists test-account logins on the `.test` domain. These are test fixtures; they were not copied into any new file.
- `vite.config.ts` puts `API_KEY` into the client bundle. No key is committed, but a build made with a real key would expose it.
- Local untracked files `.env` and `.env.local` exist in the owner's original checkout. They are ignored and were not opened.
- Process note: one masking command for `docker-compose.yml` displayed part of the placeholder database password in my own terminal output. It was not written to any file.

## Install

| Command | Result |
| --- | --- |
| `npm ci` | **Fails**: ERESOLVE. `framer-motion@11.0.8` has a peer dependency on `react@^18`, and the project has `react@19.2.3`. |
| `npm ci --legacy-peer-deps` | **Fails**: lockfile out of sync (`vite@6.4.1` in the lockfile does not satisfy `vite@7.3.8`; same for esbuild) |
| `npm install --legacy-peer-deps --no-audit --no-fund` | **Succeeds**: added 611 packages. It rewrote `package-lock.json`, which was then reverted with `git checkout -- package-lock.json` and not committed. |

## Build and typecheck

| Command | Result |
| --- | --- |
| `npm run build` | **Succeeds** (Vite, "built in 48.08s"). Largest chunk `index-*.js` 724.90 kB. `dist/` was deleted afterwards and is git-ignored. |
| `npx tsc --noEmit -p tsconfig.json` | **Fails**: `core/hooks/useGraphingEngine.ts(115,48): error TS1005: '}' expected.` (1 error reported) |
| `npx prisma validate --schema backend/prisma/schema.prisma` | **Not completed**: Prisma is not a devDependency, so `npx` fetched the latest CLI (Prisma 8), which has no `validate` command. |

## Tests

| Command | Result |
| --- | --- |
| `npm test` (`vitest run`) | **5 files passed, 18/18 tests passed**: PolicyEngine (4), socket (1), actionExecutor (4), sync (3), studentStore (6) |
| `npx vitest run --config <temp config outside repo, include backend/**/*.{test,spec}.ts> --root .` | **1 file passed, 3 failed. 5 tests passed, 3 failed.** |
| ↳ `backend/core/intelligence/PolicyEngine.test.ts` | passed (4 tests) |
| ↳ `backend/src/tutor/tutor.agent.spec.ts` | 2 failed: `ReferenceError: jest is not defined` |
| ↳ `backend/src/memory/vector-store.service.spec.ts` | 1 of 2 failed: reads `service.store`, which is undefined |
| ↳ `backend/src/tutor/tutor.service.spec.ts` | did not load: `Cannot find module '../ai/tools'` |
| `npx playwright test --list` | 4 tests in 2 files (`e2e/auth.spec.ts`, `e2e/tutor.spec.ts`) |
| `npx playwright test --reporter=line` | **Not run**: all 4 failed to launch because `chromium_headless_shell-1200` is not installed. The browser was not downloaded. Playwright output in `test-results/` was deleted. |

Note: `vitest.config.ts` includes only `src/`, `core/`, `services/`, `components/`, `hooks/` and `__tests__`, so `npm test` never runs the back-end specs.

## Code checks behind README claims

| Check | Command | Finding |
| --- | --- | --- |
| Gemini use | `git grep -l '@google/genai'`, `grep gemini-` | Used in `backend/src/ai/ai.service.ts`, tutor agents, quiz services. Model string `gemini-3-flash-preview`. |
| Vector search | `cat backend/src/memory/vector-store.service.ts` | Raw SQL with `$4::vector` insert and `ORDER BY "vector" <=> $1::vector` |
| Curriculum ingestion | `grep ingestion.service.ts` | 1,000-character chunking, `aiService.getEmbedding`, metadata type `curriculum_resource` |
| Python pipeline | `file backend/src/math/*.py`, `wc -c`, `od -c`, `sed -n 1,60p math.service.ts` | `pipeline.py` is 115 bytes, mostly U+FFFD replacement characters (bytes `EF BF BD`) with a few stray letters, and no readable Python. `keza_theme.py` is 0 bytes. `MathService.processQuadratic` returns a hard-coded mock, and the `execAsync('python3 …')` call is commented out. |
| Prisma schema vs code | `grep -c '^model ' backend/prisma/schema.prisma`; `git grep -hoE 'prisma….<model>.<op>' backend/src` | Schema has **2** models. Code accesses **24** distinct models. `git ls-files \| grep -i migration` returns nothing. |
| Auth | `grep auth.controller.ts auth.service.ts` | `local/signup`, `local/signin`, `logout`, `refresh`. `argon2.hash`/`verify`. Refresh-token hash stored. |
| Quiz endpoints | `grep @Post/@Get/@Put quiz.controller.ts` | create, get, update, publish, archive, duplicate, submit, my-attempts, class-performance |
| Offline sync | `services/sync.ts` | Zustand persisted queue `keza_sync_queue_v1`, `online` event listener, `processQueue` |
| Graph features | `git grep -l intersection\|criticalPoint` | `core/math/criticalPoints.ts`, `GraphingTutor.tsx`, board components |
| Parent view | `git ls-files components/parent`; `grep geminiService ParentDashboard.tsx` | 618-line `ParentDashboard.tsx`: link child, Gemini child report (client-side import of `services/gemini`) |
| Supabase | `git grep -lIi supabase -- ':!*.md'` | No matches. Supabase appears only in docs. |
| Study groups | `git grep -lIiE 'studygroup\|whiteboard\|liveclass\|lesson planner'`; `sed -n 45,75p tutor.gateway.ts` | `StudyGroup.tsx` joins rooms, sends `peerMessage` and `broadcastState`, and the gateway relays both. No live-classroom or lesson-planner code found. |
| Live voice | `grep connectLive` | `services/ai/providers/gemini.provider.ts:146` |
| Load testing | `git grep -lIiE 'k6\|artillery\|autocannon\|loadtest\|benchmark'` | Only markdown files match. **No load-test code or results.** `core/concurrency/StressTester.ts` runs 50 simulated in-process tasks, which is not a user-load benchmark. |
| Privacy/POPIA | `git grep -liE 'popia\|consent\|gdpr\|privacy\|anonymi'` | Only a "Referrer Policy" comment in `security.middleware.ts`. No consent, retention or deletion code. |
| CDN deps | `grep tailwind\|katex index.html` | Tailwind and KaTeX loaded from CDN |
| Back-end start | `git ls-files \| grep -i dockerfile`; no `backend/package.json` | No Dockerfile or start script committed |

## Claims I could not verify

- "About 24 test files": the count found is 11.
- Any user count, concurrency figure or "N users supported": no benchmark exists.
- The token or cost savings percentages in `QUIZ_IMPLEMENTATION_GUIDE.md` and `docs/planning/*`: not measured.
- "Built for the Google Gemini Developer Competition" (old README): no evidence in the repo.
- That the pgvector path works end to end: there is no schema or migration for the `Memory` table, and no database was started.
- That the back end runs at all: it was not started. Against the committed schema, Prisma client types for 22 of the 24 models used would be missing.
- That the Gemini features return useful output: no API key was used and no AI calls were made.
- The Playwright e2e results: not run.
- The front end in a browser: not opened in a browser for this check.

# Part 2: production hardening (branch `production-hardening`)

Run on 2026-12-11 in the same worktree, starting from commit `ccb29a1`, which adds the owner's uncommitted local work (the full Prisma schema and a tenant utility) on top of the documentation commit `f37352b`. Environment: Windows 11, Node v22.20.0, npm 11.4.2, Python 3.13.7, Git Bash. No secrets were printed. The owner's `.env` files were not opened. All verification used throwaway values generated in a scratch folder outside the repo, including a deliberately invalid Gemini key (`dummy-not-a-real-key`).

## Install

| Command | Result |
| --- | --- |
| `npm install` (after upgrading framer-motion to 12, lucide-react to 0.560 and react-window to 1.8.11, removing unused packages and the `react-virtualized-auto-sizer` dependency, and adding tailwindcss, postcss, autoprefixer, katex and tsx) | **Succeeds without `--legacy-peer-deps`** |
| `npm ci --dry-run` | **Succeeds** (exit 0). Lockfile and `package.json` are in sync. |
| `npm audit fix`, `npm update` | **Fail** with an npm 11.4.2 internal error (`Cannot read properties of null (reading 'edgesOut')` in arborist `#loadPeerSet`) |
| Bisect: `npm install --package-lock-only` with vitest `^4.1.11` vs `^4.0.16` | The crash is triggered by vitest 4.1's optional peer dependencies. vitest stays on `^4.0.16`. |
| `npm install <pkg>@<same major>` for the vulnerable direct dependencies, plus `overrides` for patched transitive versions | Applied |
| `npm audit --json` (all dependencies) | **Before: 68** (4 critical, 46 high, 15 moderate, 3 low). **After: 10** (1 critical, 1 high, 5 moderate, 3 low). |
| `npm audit --omit=dev --json` (production only) | **After: 6** (0 critical, 1 high, 4 moderate, 1 low). The high is `zod` 3 (fix is zod 4, a major upgrade). The moderates are `glob`, `minimatch`, `rimraf` and `gaxios` under `@google/genai`. |

## Typecheck and build

| Command | Result |
| --- | --- |
| `npx tsc -p tsconfig.json --noEmit` (web) | **0 errors** |
| `npx tsc -p backend/tsconfig.json --noEmit` (API) | **0 errors** |
| `npm run build` | **Succeeds.** The main chunk was 536.32 kB before removing the Gemini SDK from the browser and **472.69 kB** after. |
| `grep -lE 'generativelanguage\.googleapis' dist/assets/*.js` | **0 files.** Before the fix, 1 file contained the bundled SDK. |
| `npm run build:api` | **Succeeds**: Prisma generate, `tsc`, and postbuild (marks `dist` as CommonJS, copies `pipeline.py`) |
| `npx prisma validate` | Schema valid |
| `npx prisma migrate diff --from-empty --to-schema backend/prisma/schema.prisma --script` | Generated the initial migration: 24 `CREATE TABLE` statements, plus `CREATE EXTENSION vector` and 2 HNSW indexes added by hand |

## Unit tests

| Command | Result |
| --- | --- |
| `npm test` (`vitest run`, now including `agents/` and `backend/src/`) | **13 files, 51 tests passed** |
| `npm run test:py` (`python -m unittest discover -s backend/src/math -p "test_*.py"`) | **9 tests passed** |

New or rewritten test files: `backend/src/ai/ai-proxy.service.spec.ts` (8 tests), `backend/src/auth/dto/auth.dto.spec.ts` (4), `backend/src/config/env.spec.ts` (5), `backend/src/math/math.service.spec.ts` (2, runs real Python), `backend/src/memory/vector-store.service.spec.ts` (5), `backend/src/tutor/tutor.service.spec.ts` (6), `core/ai/schemaType.test.ts` (1), `backend/src/math/test_pipeline.py` (9). `agents/tutor.agent.spec.ts` was moved from jest globals to Vitest.

## Database and API, run for real

Docker Desktop 4.49.0 is installed but failed to start. Its backend log reports `initializing Inference manager … remove …\Docker\run\dockerInference: The file cannot be accessed by the system`. That file was not deleted. Instead, the checks below used **PGlite 0.6.3** with `@electric-sql/pglite-pgvector` 0.1.3, served over the PostgreSQL wire protocol by `@electric-sql/pglite-socket`. These were installed in a scratch folder outside the repo. `SELECT version()` reports `PostgreSQL 19.0 (PGlite 0.6.3)` and pgvector `0.8.7`. Redis was **not** running.

| Step | Result |
| --- | --- |
| `node backend/dist/backend/src/main.js` with an empty environment | Exits with `Invalid environment configuration` listing DATABASE_URL, AT_SECRET, RT_SECRET and API_KEY |
| First boot with full config | **Failed**: `Nest can't resolve dependencies of the ProgressService (… AiService …)`. Fixed by importing `AiModule` in `ProgressModule`. |
| Next boots | Failed on `TutorService` (missing `AiModule`, `MemoryModule`), then `IngestionService` (`VectorStoreService` not exported), then a missing `@nestjs/platform-socket.io`. Each was fixed and the boot retried. **On `main`, the API could not have started.** |
| Boot with no database reachable | Logged "Successfully established link with PostgreSQL" anyway: with a driver adapter, `$connect()` does not connect. Fixed to run `SELECT 1`. It now retries 5 times and exits with an error. |
| Boot with no Redis | Hung before listening: `AnalyticsService.onModuleInit` awaited a Redis call. Fixed to schedule the job without blocking. Readiness now reports Redis. |
| `npx prisma migrate deploy` against empty PGlite | **"All migrations have been successfully applied."** |
| `npx prisma db seed` | **"Seeded demo school, 3 demo accounts and Grade 10 maths curriculum."** |
| API boot (`NODE_ENV=production`) | **Listens.** 57 routes mapped. |
| `node e2e.mjs` (end-to-end script in the scratch folder; output below) | **28 passed, 0 failed** |

End-to-end checks (exact output):

```
PASS  GET /api/health is 200  (status 200)
PASS  GET /api/health/ready: database + pgvector ok  (database=ok)
PASS  GET /api/health/ready: 503 while Redis is down  (status 503, redis=down: redis timed out)
PASS  GET / serves the built web app  (status 200)
PASS  Built web app has no Gemini key placeholder
PASS  Sign in as seeded student returns tokens  (status 200)
PASS  Wrong password is rejected  (status 403)
PASS  GET /auth/me returns the real role  (role=STUDENT)
PASS  GET /auth/me does not leak password hashes
PASS  GET /auth/me without a token is 401  (status 401)
PASS  Refresh token issues a new access token  (status 200)
PASS  Access token cannot be used as a refresh token  (status 401)
PASS  Self-signup as ADMIN is refused  (status 400)
PASS  Signup with a short password is refused  (status 400)
PASS  Valid student signup succeeds  (status 201)
PASS  POST /math/quadratic computes roots via Python  (roots=[2,3])
PASS  a = 0 is a 400  (status 400)
PASS  Non-numeric input is a 400 (no shell)  (status 400)
PASS  Maths endpoint needs auth  (status 401)
PASS  AI proxy with an invalid key returns 502 (no key or upstream detail in body)  (status 502)
PASS  AI proxy needs auth  (status 401)
PASS  AI proxy validates its input  (status 400)
PASS  YouTube search without a key is 503  (status 503)
PASS  Sign in as seeded teacher  (status 200)
PASS  Teacher can list quizzes (DB query succeeds)  (status 200)
PASS  Disallowed origin gets no CORS allow header  (status 200)
PASS  Allowed origin gets the CORS allow header
PASS  Repeated sign-in attempts are rate limited (429)  (statuses 403,403,429,429,429,429,429)

28 passed, 0 failed
```

Notes on that run:
- An earlier run returned 500 for the AI proxy and 404 for a disallowed origin. Both were fixed (502 with a generic message; no CORS headers instead of an error) before the run above.
- Running the script twice within a minute gives 5 failures with status 429. That is the sign-in and sign-up throttle working (5 and 3 per minute per IP), so the run above was made on a fresh server.
- The "invalid key" check made one real request to Google with the dummy key and the text "hi". Google returned "API key not valid".

## Browser check

| Step | Result |
| --- | --- |
| Open `http://localhost:3099` (web app served by the API) in the built-in browser | Login page renders. No console errors. No demo badge or mock-credentials panel (production build). |
| Sign in as `student@demo.test` with the seeded password | `POST /api/auth/local/signin` 200, then `GET /api/auth/me` 200. Student portal shows "Demo Student", Grade 10, and "No Courses Yet". No console errors. |
| Dashboard with no progress data | Showed **"All Topics Mastered – Great job!"** at 0% mastery. Changed to "No Progress Yet" when there is no mastery data. |
| Rebuild, restart, re-run `e2e.mjs` | **28 passed, 0 failed** |
| Reload the page after the access token expired | `GET /auth/me` 401, then `POST /auth/refresh` **403**: the end-to-end script had signed in as the same student since, and the API keeps one refresh token per user, so the browser's session was revoked. The app signed out cleanly to the login page. (One active session per user is a design limitation, not a crash.) |
| Sign in again | Dashboard shows **"No Progress Yet"**. The only console errors are the browser logging the 401 and 403 above. |

## Not verified

- **The Docker images and compose stack**: not built or run (Docker Desktop would not start).
- **The real PostgreSQL image** (`pgvector/pgvector:pg16`): migrations ran on PGlite (PostgreSQL 19.0 engine), not on it.
- **Redis and BullMQ jobs**: Redis was not running, so the readiness check reports it down and no queued job was processed.
- **AI answer quality, embeddings and quiz caching with real vectors**: no valid Gemini key was used.
- **The GitHub Actions workflow**: written, not run (nothing was pushed).
- **Playwright e2e tests**: not run.
- **Load or performance**: not tested. No user-capacity claim is made.
- **Socket.io study groups and the tutor gateway**: they register at boot, but no client connected.

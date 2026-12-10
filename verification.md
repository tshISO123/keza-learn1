# Verification log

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

# Changes: claims removed or relabelled

All changes are on branch `interview-readme`. Document text was not deleted from moved files. Each moved file gained a banner at the top, and the original content follows unchanged. Evidence for every "why" below is in `verification.md`.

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

## Not changed (outside the brief, flagged for you)

- `docker-compose.yml`: hard-coded placeholder DB password and JWT secrets
- `vite.config.ts`: exposes `API_KEY` to the browser
- `QUICK_TEST_REFERENCE.md`: still lists test-account logins (`.test` domain)
- Code, tests, `package.json` and lockfile were not modified.

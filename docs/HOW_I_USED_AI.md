# How I used AI to improve Keza Learn

This is an account of how I used an AI coding assistant to audit Keza Learn and bring it towards production quality, without deploying it. It covers what I asked for, what the assistant did, what it got wrong, and what I decided myself. Every number in it comes from `verification.md`.

## The tool

- **Claude Code** (Anthropic), running in the Claude desktop app on my Windows machine, using the Claude Opus 5.5 model.
- It worked in a separate git worktree, so my original checkout was never touched. It could read and edit files, run commands (npm, tsc, Vitest, Prisma, Python), and drive a built-in browser to check the running app.
- All of this happened in one working session on 11 December 2026. The work is in two local branches: `interview-readme` (documentation) and `production-hardening` (code).

## Phase 1: an honest audit before any code changes

**What I asked for.** I wanted the repository to be easy to verify in a job interview *without making it look bigger than it is*. I gave the assistant six rules up front:

1. Don't rewrite, squash or backdate git history, or pad the commit count.
2. Don't invent or round up any number. Every figure must come from a command it ran, and each command goes in `verification.md`.
3. Don't change repository visibility, force-push or open pull requests without asking me.
4. Never print or commit secrets; report only the file name.
5. Don't add student data, names of minors or real credentials anywhere.
6. Commit locally only, on its own branch. Don't push.

**What the assistant did.**
- **Ran the project's own checks and recorded the results.** Install failed without `--legacy-peer-deps`. `tsc` failed on a truncated file. 18 front-end tests passed. The back-end tests were not part of `npm test`, and 3 of their 4 files failed or would not load.
- **Compared the docs with the code.** The Prisma schema had 2 models while the code used 24. The "Python maths pipeline" returned a hard-coded mock, and `pipeline.py` was 115 bytes of corrupted characters. There was no load test anywhere behind "10k users" claims. One document reported a 92.3% pass rate for tests that had never been run.
- **Scanned for secrets.** No API keys or private keys were in the git history. It flagged that `vite.config.ts` would put the Gemini key into the browser bundle and that `docker-compose.yml` hard-coded placeholder secrets.
- **Rewrote the README** to describe only what the code does, and moved planning and "simulated" documents into labelled folders. Their text was kept, with a banner on each.

**Why it mattered.** Before this, the repository made claims I couldn't have defended in an interview. Afterwards, every claim could be traced to code or to a command.

## Phase 2: fixing the app

**What I asked for:** "fix the app, make it production grade without hosting it, then write a document of how I used AI to improve the app."

**Decisions I made along the way:**
- **Don't push anything.** The work stays local until I review it.
- **Build on my own uncommitted local work** (a fuller Prisma schema I had been writing) rather than start from `main`. The assistant brought it in as its own commit, so my work stays separate from its changes.
- **Use Docker Desktop for a real database.** That didn't work out (see "What went wrong"), and the assistant found another way.

**How the assistant worked.** It used the same loop each time: read the code, change it, run a check, and look at the result before moving on. The main pieces of work:

| Area | What the AI found | What it changed |
| --- | --- | --- |
| API keys | The browser held the Gemini and YouTube keys and called Google directly | A server-side AI proxy with auth, rate limits, quota and input validation. The browser calls `/api/ai/*`. Later it found the Gemini SDK still in the browser bundle for a single enum, and removed it (main chunk 536 kB to 473 kB). |
| Login | The password `password` worked for mock users even in production builds. Every real login was treated as a student. Anyone could sign up as ADMIN. | Mock logins only in a local demo mode. Real role read from a new `/auth/me`. ADMIN blocked. Password minimum. Token refresh. |
| Fake data | Quiz errors were replaced by invented results, and every user saw sample students | All of it gated behind demo mode, with a visible "Demo mode" badge |
| Database | No migrations and no table for the vector store | A full initial migration with pgvector and vector indexes. Raw SQL moved to bound parameters, with a test that sends a SQL-injection string and checks it never reaches the query text. |
| Maths | The Python pipeline was a mock | A real standard-library implementation with 9 Python tests, called safely from the API |
| Tooling | No way to build or start the API, no CI, 68 npm audit findings | Scripts, a Dockerfile, an env-driven compose file, `.env.example`, a CI workflow, and the audit cut to 10 findings (0 critical in production dependencies) |
| Tests | 18 tests, back-end tests excluded and broken | 51 unit tests and 9 Python tests, plus a 28-check end-to-end script against the running API |

## The most useful moment: running it for real

Once the typecheck and the unit tests were all green, the code *looked* finished. I'd agreed to start Docker so we could run it properly. When the assistant booted the API for the first time, it found problems no static check could:

1. The API **could not start at all**. Four dependency-injection errors (modules not importing what their services needed) and a missing Socket.io package. This was true on `main` as well, so the back end had never been run.
2. It **logged "connected to PostgreSQL" when no database existed**, because Prisma's `$connect()` does nothing with a driver adapter. That log line would have hidden a real outage.
3. It **hung forever, silently**, if Redis was down.
4. The AI proxy turned Gemini errors into a generic 500, and blocked CORS requests came back as a confusing 404.
5. A learner with no data was told **"All Topics Mastered – Great job!"**

Each was fixed and re-checked. This is the main thing I learned: **passing types and unit tests is not the same as working software**, whether a person or an AI wrote the code.

## What went wrong, and how it was handled

I want this part on the record, because using AI well includes catching its mistakes.

- **Docker Desktop wouldn't start.** Its log showed a stuck internal socket file. The assistant did not delete files in Docker's own folders without my permission. Instead, it ran the database checks on **PGlite**, a real PostgreSQL engine compiled to WebAssembly, with pgvector, installed in a scratch folder outside the project. The trade-off is stated plainly: the Docker image and compose file are written but **not yet built or run**.
- **The assistant broke its own files a few times.** Shell-quoting slips turned `\n` and `\r` in code into real line breaks. The compiler or the tests caught every case, and they were fixed before moving on, but it shows that AI edits need the same checks as anyone's.
- **npm itself crashed** on an upgrade. The assistant narrowed it down to one package (vitest 4.1) and left that dev-only upgrade for later instead of forcing it. It recorded the remaining advisories rather than hiding them.
- **A number crept into the change log** ("30+ type errors") that couldn't be traced to a logged command. It was found on review and removed, per rule 2.
- **The end-to-end script failed 5 checks on a second run.** That turned out to be the login rate limiter working (429 Too Many Requests). It was recorded, and a check that proves the limiter works was added.

## How data and secrets were handled

- My `.env` files were never opened. All testing used throwaway values generated in a scratch folder outside the repository, including a deliberately invalid Gemini key.
- Demo data uses generic names ("Demo Student") and `.test` email addresses. No real people or learners appear anywhere.
- Nothing was pushed, no pull request was opened, and git history was not rewritten.

## What I did, and what the AI did

The assistant wrote most of the new code, tests and documents, and ran every check. My part was to:

- set the rules (honesty, no invented numbers, no secrets, no pushing) before any work started
- make the decisions (build on my local work, keep everything local, get a real database running)
- read the evidence: the test output, the end-to-end results, and the honest list of what is *not* done

Before I treat this work as mine to merge, I still need to review the full diff myself.

## What is still not done

These are listed in the README too:

- Never deployed and never load tested. No user-capacity claims.
- The Docker image, compose stack and GitHub Actions workflow are written but not run.
- AI answer quality was not checked: no valid Gemini key was used.
- Tokens are in `localStorage`. There is no email verification or password reset, and only one session per user.
- Live voice is disabled until it can use server-issued tokens.
- Some dashboards still lack back-end endpoints.
- **No POPIA work**: consent, parental consent, retention and deletion must come before any real learner uses it.

## If asked about this in an interview

> "I used Claude Code as a pair programmer, under rules I set: no invented numbers, everything logged, nothing pushed. First it audited the repo honestly, which meant removing claims I couldn't back up. Then it hardened the app. It moved the AI key server-side, fixed login, added migrations, made the maths pipeline real, and got tests from 18 to 51 plus a 28-check end-to-end run. The most valuable part was actually booting the API. It turned out it had never been able to start, even though everything compiled. I reviewed the evidence and made the calls; the AI did most of the typing."

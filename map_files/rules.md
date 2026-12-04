# CampNav — Project Rules

**Purpose:** Rules for anyone (human or AI) contributing code to this project. Read this before writing any code. If you are an AI agent picking up this project, read `memory.md` first, then this file.

---

## 1. Source of Truth

- `prd.md` — what to build and why
- `architecture.md` — how it's structured (data model, API, screens)
- `design.md` — how it should look
- `phase.md` — what to build right now, in what order
- `memory.md` — what was done last, and what's next

If any of these conflict, resolve in this order: **PRD > Architecture > Phase plan > Design**. If still unclear, flag it instead of guessing.

---

## 2. Coding Conventions

- **Naming:** follow the existing TypeScript conventions in the monorepo. Match neighbouring files.
- **Folder structure:** Follow the structure defined in `architecture.md` §6 — don't invent a new structure without updating that file too.
- **Comments:** Comment *why*, not *what*, for anything non-obvious (e.g., "why we cache this locally" not "this caches the value").
- **No hardcoded secrets:** API keys, CHARUSAT SSO credentials, and DB connection strings go in environment variables (`.env`), never committed to the repo.
- **Commit messages:** `[module] short description` — e.g. `[auth] add JWT refresh logic`, `[events] fix registration duplicate bug`.

---

## 3. Hard Rules (never break these)

1. **No fabrication.** Never invent coordinates, routes, distances, ETAs or straight-line walking paths.
2. **Honest verification.** Never mark unverified GIS, CAD or approach data VERIFIED. Keep `source`, `sourceReference` and `verificationStatus` unchanged.
3. **Zero-trace privacy.** Live GPS stays in RAM. Never store it in the database, device storage or logs, and never log accuracy or position history. A route that started from GPS is not cached on disk.
4. `ROUTING_ENABLE_DEBUG_PROFILE` is never true in production, and production seeds never contain default credentials.
5. Do not rewrite unrelated modules, change the stack, or replace the navigator.
6. Never claim a test passed unless it was run. Label anything not run "unverified".
7. The monorepo is the source of truth. If a document disagrees with the code, report it.

---

## 4. AI Tooling Rules (Antigravity)

- Pick the model in the Antigravity dropdown. Use Gemini 3.1 Pro (High) for planning, Gemini 3.7 Flash for quick edits, and Claude Sonnet 4.6 if file edits fail on Gemini.
- The agent must state which model it used in every `memory.md` entry.
- Work phase by phase (`phase.md`). Show a plan, wait for approval, implement in small commits, paste raw test output, report what was not tested.
- Keep Terminal and file permissions on review while the project is being set up.
- Never paste API keys, tokens or passwords into the agent chat.
- Security-sensitive changes (auth, token handling, survey sync) get their own commit and a manual review, whichever model wrote them.

---

## 5. Do's and Don'ts

**Do:**
- Add an entry at the top of `memory.md` at the end of every session.
- Update `phase.md` only with evidence, such as raw test output.
- Flag unclear requirements instead of guessing.

**Don't:**
- Don't build a custom map or a custom login. The campus uses Google Maps, and sign-in is domain-locked.
- Don't merge the legacy starter dataset into production data.
- Don't polish every screen at once. Polish the map flow and the main student path first.
- Don't skip `memory.md`. The next session depends on it.

---

## 6. Testing Expectations

- Every new endpoint needs a happy-path test and a failure test (bad input, unauthorized).
- Routing logic needs tests with simulated GPS walks, including jitter, a wrong-way walk and a stationary user.
- Add a test that fails if coordinates reach storage or logs.
- Check real routes on campus before Phase 5 is marked Done.

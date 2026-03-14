
# KezaLearn Validation & Resilience Standards (v1.0)

This document serves as the master reference for all data integrity checks within the Fundi Dashboard & Student Portal. Adherence to these rules prevents "Silent Corruption" and UI crashes.

---

## 1. User Authentication (Frontend & Backend)
**Primary Schema:** `UserValidationSchema` (Zod) / `AuthDto` (NestJS)

| Field | Type | Constraint | Error Message (UI) | Fallback (System) |
| :--- | :--- | :--- | :--- | :--- |
| `email` | String | Valid Email Regex | "Invalid email format" | **Reject Request** |
| `username` | String | Min 3 characters | "Username must be at least 3 letters" | **Reject Request** |
| `password` | String | Min 6 characters | "Password must be at least 6 characters" | **Reject Request** |
| `name` | String | 2 - 50 characters | "Name must be at least 2 letters" | `"Learner"` |
| `role` | Enum | `STUDENT`, `TEACHER`, `ADMIN`, `HEADMASTER`, `PARENT` | "Invalid persona selected" | `STUDENT` |
| `grade` | String | Matches `7-12` or `N/A` | "Grade must be between 7-12" | `"10"` |

---

## 2. AI Defensive Wrapper (Thandi Resilience Layer)
**Implementation:** `callAiDefensively<T>`
**Purpose:** Scrubbing malformed LLM outputs and enforcing JSON contracts.

### A. Cleaning & Sanitization
- **Markdown Stripping**: Aggressively remove ` ```json ` and ` ``` ` blocks.
- **conversational Filter**: Locate the first `{` or `[` and the last `}` or `]` to extract payload.
- **Syntax Repair**: Heuristic closing of brackets/quotes if the AI stream is truncated.

### B. Validation Contract
- **Schema Mapping**: Every AI call must provide a **Zod Schema** (for JS runtime) and a **Gemini Type Schema** (for API-level enforcement).
- **Retry Logic**: 2 retries on validation failure. Each retry includes the specific validation error in the prompt to help the AI self-correct.
- **Fallback**: If all retries fail, return a pre-defined `fallback` object (e.g., `totalScore: 0`).

---

## 3. Pedagogical Data (Progress & Assessment)
**Primary Schema:** `AssessmentZodSchema` / `LogActivityDto`

| Field | Type | Constraint | Fallback |
| :--- | :--- | :--- | :--- |
| `totalScore` | Number | Integer 0 - 100 | `0` |
| `score` (API) | Number | Float 0.0 - 1.0 | `0.0` |
| `bloomLevel` | Enum | Bloom's Taxonomy Levels | `Remember` |
| `difficulty` | Enum | `Beginner`, `Intermediate`, `Advanced` | `Beginner` |
| `feedback` | String | Max 500 chars (concise) | `"Submission processed."` |

---

## 4. Smart Board & Intuition Visuals (Function Calls)
**Primary Schema:** `GeometryCommandSchema` / `IntuitionSceneSchema`

- **Anchor Requirement**: All lines/shapes MUST reference a named `point`.
- **Command Security**: Block any `visualData` containing `<script>` tags or `javascript:` uris.
- **Mode Isolation**: 
    - `isGraph: true`: Coordinates -10 to 10.
    - `isGraph: false`: Coordinates 0 to 100.
    - `mode: intuition`: Animation steps must have unique object IDs for morphing.

## 5. Conflict Resolution Policy (Offline-First)
1. **Timestamp Authority**: The local timestamp of an action is preserved.
2. **FIFO Queue**: mutations are processed in the order they occurred.
3. **Optimistic UI**: Stores update locally first; the `SyncManager` handles backend reconciliation in the background.

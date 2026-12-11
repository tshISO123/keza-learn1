> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---


# Fundi / KezaLearn Data Shape Contract v1.0

This document defines the strict data structures and validation rules for the KezaLearn PWA. All application logic, AI prompts, and database schemas must adhere to these shapes to ensure system stability and predictable AI behavior.

## 1. User & Authentication
**Zustand Store:** `authStore`
**Rule:** Missing gamification or setting fields must be initialized with defaults.

| Field | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Required | Unique identifier (e.g., `u-123`) |
| `role` | `UserRole` | Required | `ADMIN`, `HEADMASTER`, `TEACHER`, `PARENT`, `STUDENT` |
| `grade` | `string` | `"N/A"` | Critical for curriculum matching |
| `kezaCoins` | `number` | `0` | Primary gamification currency |
| `activeVoice` | `VoiceId` | `"Kore"` | `Kore`, `Charon`, `Puck`, `Fenrir`, `Zephyr` |
| `language` | `EN` \| `ZU` \| `XH` | `"EN"` | User interface preference |

---

## 2. Curriculum Hierarchy
**Zustand Store:** `contentStore`
**Rule:** Content is polymorphic. Handle `ModuleItem.content` based on `ModuleItem.type`.

### Course Object
- `curriculumStandard`: `CAPS`, `IEB`, `Cambridge`, `Custom`.
- `modules`: Array of `Module` objects.

### Module Item Types
- `video`: `content` contains a YouTube URL.
- `note`: `content` contains Markdown strings.
- `quiz` / `past_paper`: `content` is a label; `quizData` (Array of `QuizQuestion`) is required.
- `ai_lesson`: `content` contains stringified JSON matching `LessonZodSchema`.

---

## 3. Student Progress & Mastery
**Zustand Store:** `studentStore`
**Rule:** Competency is a derived visual state from a numeric 0.0-1.0 score.

### Mastery Levels (Traffic Light Logic)
| Level | Range | Label | Visual |
| :--- | :--- | :--- | :--- |
| `GREEN` | `0.7 - 1.0` | Achieved | Green Badge |
| `YELLOW` | `0.4 - 0.69` | Developing | Yellow/Amber Badge |
| `RED` | `0.0 - 0.39` | Struggling | Red Badge |
| `NOT_STARTED` | `null` | Not Started | Grey Badge |

### Student Object
- `engagementScore`: `0-100` (Calculated by interaction time/frequency).
- `masteryScore`: `0-100` (Weighted average of all topic scores).
- `memoryBank`: Array of `MemoryEntry` (Used for AI session RAG).

---

## 4. AI Tutor Protocol (Thandi)
**Engine:** `useTutorEngine`
**Rule:** AI must only respond with a JSON array of `TutorBlock` objects.

### TutorBlock Shapes
- `explanation`: `content` is string text.
- `math`: `content` is LaTeX string (No delimiters needed inside JSON).
- `question`: `content` is a Socratic prompt.
- `buttons`: `content` is an array of `{ label, action, style }`.
- `visual`: `content` is specialized data for the `SmartBoard` (X-Ray, Geometry, etc.) or `IntuitionLab` (Scene, Steps).

---

## 5. Pedagogical Guardrail Layer
**Utility:** `safeAiParse<T>(raw, schema, fallback)`

### Validation Rules
1. **JSON Cleaning**: Strip markdown wrappers (```json ... ```).
2. **Heuristic Repair**: Auto-close brackets/quotes for truncated streaming responses.
3. **Coercion**: If a non-essential key is missing (e.g., `feedback`), apply the schema's `.default()` value.
4. **Hard Fallback**: If parsing fails completely, return the `fallback` object to prevent UI crashes.

### Common Fallbacks
- `AssessmentResult`: `totalScore: 0`, `feedback: "Error calculating score."`
- `QuizQuestion[]`: `[]` (Empty list)
- `Curriculum`: `strands: []` (Empty tree)

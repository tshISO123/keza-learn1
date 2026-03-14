
# KezaLearn Data Validation Policy (MVP v1.0)

This document defines the strict constraints for data entering our system. All components must use these rules to prevent "Silent Corruption" of the user's pedagogical state.

## 1. User Identity (Frontend & Backend)
- **Email**: Must be a non-empty string matching `^[^\s@]+@[^\s@]+\.[^\s@]+$`.
- **Name**: 2-50 characters. If malformed, fallback to "Community Member".
- **Role**: Strictly enforced Enum. Defaults to `STUDENT`.
- **Grade**: 1-12. If out of range, default to "10" (Primary Target Grade).

## 2. AI Tutor Blocks (Streaming & Final)
- **Structure**: Every message from Gemini must be an array of `TutorBlock`.
- **Block Types**: Only `explanation`, `step`, `math`, `visual`, `question`, `buttons`, `whiteboard` are valid.
- **Visual Payloads**: Must be strictly validated against the `GeometryCommandSchema`. If the AI generates an unsupported command, the component must discard the command but render the text.

## 3. Analytics & Progress
- **Score**: 0.0 to 1.0 (float) or 0 to 100 (int). Always normalize to percentage before UI rendering.
- **Engagement Duration**: Must be > 0. If AI reports a negative or zero duration, ignore the record.

## 4. Conflict Resolution
- **Offline Trumps Online**: If a student completes a lesson offline and then connects, the local timestamped completion record is authoritative.
- **Zod Enforcement**: No data from the `api.ts` or `geminiService.ts` should touch a Zustand store without passing a `safeParse` or `safeAiParse` check.

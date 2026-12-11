> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# Keza Learn Caching & Invalidation Strategy (v1.0)

This document outlines the strategic caching layer implemented to reduce Gemini API costs, decrease latency, and ensure data consistency across the PWA.

---

## 1. AI Intelligence Cache (Gemini Layer)
**Implementation:** `AiService.withCache`
**Logic:** SHA-256 Fingerprinting (Hashing the model, system prompt, tools, message, and recent history).

| Function | TTL (Default) | Cache Key Components | Purpose |
| :--- | :--- | :--- | :--- |
| `generateSafeResponse` | 24 Hours | `userId`, `model`, `systemInstruction`, `tools`, `history[-2:]`, `message` | Prevent double-billing for common educational queries (e.g., "Explain long division"). |
| `getEmbedding` | 7 Days | `text` (Redacted) | Similarity search vectors are static for static curriculum content. |

---

## 2. Application State Cache (Backend API)
**Implementation:** NestJS `CacheModule` (In-Memory/Redis)

| Resource | TTL | Invalidation Trigger (Write Action) |
| :--- | :--- | :--- |
| `student_progress_{userId}` | 60 Seconds | `logActivity`, `clearUserCache` |
| `subject_{id}` | 5 Minutes | `updateSubject`, `deleteSubject` |
| `all_subjects` | 5 Minutes | `createSubject`, `updateSubject`, `deleteSubject` |
| `curriculum_full_tree` | 10 Minutes | Any change to Subjects, Topics, or Subtopics |

---

## 3. Frontend Persistence (PWA Layer)
**Implementation:** Zustand `persist` middleware with IndexedDB adapter.

| Store | Storage Type | Capacity | Notes |
| :--- | :--- | :--- | :--- |
| `authStore` | `localStorage` | 5MB | Fast sync access for tokens and basic user profile. |
| `contentStore` | `IndexedDB` | Unlimited | Full curriculum tree for offline browsing. |
| `studentStore` | `IndexedDB` | Unlimited | Mastery metrics and the last 30 AI Tutor sessions. |
| `syncStore` | `IndexedDB` | Unlimited | The mutation queue for offline-to-online reconciliation. |

---

## 4. Manual Invalidation (Troubleshooting)

If users report "Stale Content" or "Wrong AI Answers" during testing, use these methods to force a refresh:

### A. Clear AI Cache for a Specific User
The system automatically invalidates the AI context when a student's mastery changes. To trigger this manually:
- **Backend**: Call `AiService.clearUserCache(userId)`. This increments the `user_cache_version`, effectively making all previous fingerprints for that user "miss."

### B. "Regenerate" Button (UI)
The "Regenerate" action in the tutor interface sets the `bypassCache` flag to `true`.
- **Effect**: Deletes the specific SHA-256 fingerprint from the cache and forces a fresh call to the Gemini Engine.

### C. Hard Reset (Developer Console)
To wipe all local storage and IndexedDB caches on the client:
```javascript
// Run in Browser DevTools
indexedDB.deleteDatabase('KezaLearn_DB');
localStorage.clear();
location.reload();
```

---

## 5. Security Guardrails
1. **PII Isolation**: The cache key includes `userId`. A response generated for *Student A* will never be served to *Student B*, even if the prompt is identical.
2. **Redaction**: Logic in `AiService` redacts sensitive information (IDs, Phones) *before* the message is hashed or sent to the cache/Gemini.

---
*Last Updated: Performance & Cost Optimization Sprint*
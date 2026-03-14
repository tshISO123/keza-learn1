
# Keza Learn Developer & AI Engineer Guide

## 1. The "Thandi" Interaction Loop
When a user sends a message in `InteractiveTutor.tsx`:
1.  **Capture**: `useTutorEngine.ts` receives the input.
2.  **Routing**: 
    - If **Online**: Dispatched via `socket.ts` to the NestJS `TutorGateway`.
    - If **Offline**: Dispatched to `core/ai/local.ts` (Rule Engine).
3.  **Inference**: NestJS `TutorService` builds a context-aware prompt using `PromptBuilderService` (RAG logic).
4.  **Execution**: The model returns text + tool calls.
5.  **Reconciliation**: `actionExecutor.ts` on the frontend validates tool arguments using **Zod** and updates the Zustand stores or triggers UI changes.

## 2. Storage Strategy (Sprint 2 Update)
We use a hybrid storage approach managed via `getPlatformStorage(type)`:
- **LocalStorage (`type: 'small'`)**: Used for session tokens and UI settings (`authStore`, `uiStore`). Max 5MB, fast synchronous access.
- **IndexedDB (`type: 'large'`)**: Used for persistent large-scale data (`contentStore`, `studentStore`, `syncStore`). Virtually unlimited capacity, asynchronous access.

## 3. Concurrency & Stress Testing
To ensure the application handles high-traffic without deadlocks:
- **Frontend Test**: Open the browser console and type `window.runStressTest()`. This fires 50 simultaneous parallel requests through the `TaskRunner` and logs the timing.
- **Backend Test**: Run `npm test backend/src/memory/vector-store.service.spec.ts` to verify the thread-safety of the in-memory vector store.

## 4. Debugging Tool Calls
AI-generated JSON is notoriously fragile. 
- **Validation**: Every tool call is validated against a schema in `services/ai/actionExecutor.ts`.
- **Parsing**: `services/ai/utils.ts -> cleanAndParseJSON` handles common LLM formatting errors (like markdown wrappers).
- **Tracing**: Check the browser console for `[ActionExecutor] 🟢 Start` and `[ActionExecutor] 🧠 Competency Logged`.

## 5. Offline/Sync Logic
1. Mutations are added to `useSyncStore` (Stored in IndexedDB).
2. `SyncManager.ts` listens for the `online` event or runs every 30 seconds.
3. Items are processed FIFO with **Exponential Backoff** on network failures.

## 6. Specialized Subject Logic
- **Intuition Lab**: Uses a "Director Script" pattern (`renderIntuitionScene`). The AI is prompted to act as a cinematographer, defining `steps`, `durations`, and `objects` to create animations.
- **Graphing Lab**: Uses the `ScientificSlate` renderer powered by a Web Worker to calculate float32 arrays for high-performance plotting.

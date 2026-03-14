
# Keza Learn Error Handling Standards (v1.0)

This document outlines the protocol for identifying, logging, and recovering from failures within the Keza Learn ecosystem.

---

## 1. Async Call Wrapper Protocol
All external interactions (API, AI, WebSockets) must follow the **Defensive Async Pattern**.

### Pattern:
```typescript
try {
    setStatus('loading');
    const result = await someServiceCall();
    handleSuccess(result);
} catch (e: any) {
    // 1. Log structured error for observability
    logger.logError('NETWORK_ERROR', e.message, 'User performing X action', { metadata: '...' });
    
    // 2. Notify user via ephemeral toast (Friendly, non-technical)
    toast.error("Connection Interrupted", "We're having trouble reaching the server. Check your link.");
    
    // 3. Update local state to allow recovery
    setStatus('error');
} finally {
    if (status !== 'error') setStatus('idle');
}
```

---

## 2. Standard UI Error Components

### `<ErrorBoundary />`
- **Location:** `components/common/ErrorBoundary.tsx`
- **Usage:** Wrap high-level route segments or fragile visual widgets (like the Smart Board).
- **Behavior:** Catches React render crashes and prevents the whole app from going white.

### `<ErrorBanner />`
- **Location:** `components/common/ErrorBanner.tsx`
- **Usage:** Persistent errors that block a specific workflow (e.g., "Offline: Some features limited").
- **Behavior:** Top-of-page or top-of-section dismissible notification with optional `onRetry`.

### `toast.error()`
- **Location:** `services/toast.ts`
- **Usage:** Transient failures (e.g., "Failed to save note").
- **Behavior:** Auto-dismissing bottom-right notification.

---

## 3. AI Intelligence Failures
Gemini API calls are wrapped in the **Thandi Resilience Layer** (`callAiDefensively`).

| Failure Scenario | Model Error Code | Handling Strategy |
| :--- | :--- | :--- |
| **Rate Limited** | `429 Too Many Requests` | Show `toast.warning`. Backoff 2s and retry once. If fail again, suggest "Switch to Offline Mode". |
| **Inference Timeout** | `N/A (Request Aborted)` | Log as `AI_STREAM_FAILURE`. Provide fallback UI data (e.g., empty string or default explanation). |
| **JSON Corruption** | `N/A (Parse Error)` | Trigger `repairJSON` heuristic. If repair fails, use the `fallback` object provided to `callAiDefensively`. |
| **PII Violation** | `400 (Safety Block)` | The `SanitizerService` on the backend should prevent this. If it happens, show "Keza is protecting your privacy: Please don't share ID numbers." |

---

## 4. Conflict & Data Integrity
When `isOffline` is true, the system switches to **Optimistic UI**.

1. **Mutation Queue**: All writes are stored in `useSyncStore` (IndexedDB).
2. **Reconciliation**: On reconnection, `SyncManager` processes the queue. 
3. **Collision**: If a server-side record is newer, the user is prompted via `ErrorBanner` to "Keep Local" or "Refresh from School".

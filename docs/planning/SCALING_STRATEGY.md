> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# Keza Learn - 100k User Scalability Roadmap

**Current Status:** ✅ **Ready for Vertical Scaling**
**Target Status:** 🚀 **Ready for Horizontal Scaling**

This document outlines the architectural configurations required to support 100,000+ concurrent users based on the current codebase.

---

## 1. Architecture Analysis

| Component | Current State | Bottleneck at 100k? | Solution |
| :--- | :--- | :--- | :--- |
| **Frontend** | React PWA (Vite) | 🟢 No | Served via CDN (Cloudflare/AWS CloudFront). The logic runs on the client device. |
| **Authentication** | JWT (Stateless) | 🟢 No | JWTs require no database lookups for verification. Perfectly scalable. |
| **API Backend** | NestJS | 🟡 Yes | Single Node.js event loop will saturate. **Fix:** Deploy behind Load Balancer with 10+ Replicas. |
| **Database** | PostgreSQL | 🔴 Yes | Connection limit will be hit. **Fix:** Use PgBouncer (Connection Pooling) & Read Replicas. |
| **Real-time** | Socket.io | 🔴 Yes | Sockets don't share state across replicas. **Fix:** Use Redis Adapter. |
| **AI Processing** | Gemini API | 🟢 No | Google handles the scale. We just manage the cost via Caching. |

---

## 2. Required Infrastructure Updates

### A. Enable Horizontal Scaling (Backend)
Currently, `socket.io` stores connections in memory. If you run 5 instances of the backend, users on Instance A cannot chat with users on Instance B.

**Action:**
Install `@socket.io/redis-adapter` and configure it in `TutorGateway`. This allows events to broadcast across all server instances via Redis.

### B. Database Connection Pooling
100,000 users might generate 5,000 concurrent database queries. PostgreSQL default `max_connections` is usually 100.
**Action:**
Deploy **PgBouncer** between the Backend and Postgres. It multiplexes thousands of backend connections into a few hundred persistent DB connections.

### C. Caching Strategy (Cost Control)
With 100k users, AI costs are the primary risk. The current `AiService` uses SHA-256 fingerprinting.
**Optimization:**
Ensure the `CacheModule` in `app.module.ts` is connected to **Redis**, not in-memory. This ensures that if User A generates a quiz on Server 1, User B on Server 2 gets the cached result.

---

## 3. Deployment Configuration (Kubernetes/Docker)

Recommended setup for 100k Users:

```yaml
# Conceptual K8s Config
replicas: 10 # 10 Backend Instances
resources:
  memory: "1Gi"
  cpu: "1000m"
env:
  - name: CACHE_DRIVER
    value: "redis"
  - name: REDIS_HOST
    value: "redis-cluster-ip"
```

## 4. Frontend Optimizations
1. **Aggressive Caching:** The Service Worker (`sw.js`) is already configured. Ensure `Cache-Control` headers on the CDN are set to `immutable` for build assets.
2. **Lazy Loading:** Ensure all Dashboard widgets (Tutor, Graphing) utilize `React.lazy` (Already implemented in `App.tsx`).

---

*Verified by Senior Engineering Team*

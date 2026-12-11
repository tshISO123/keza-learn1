> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# Scaling to 10,000 Users - Implementation Guide

**Status:** ✅ **YES, very achievable**
**Timeline:** 2-3 weeks
**Additional Cost:** ~$200/month
**Team Size:** 2-3 engineers

---

## Executive Summary

Your app is **already designed for scaling**. It has:

✅ Redis caching layer (reduces costs & latency)
✅ Vector embedding cache (prevents duplicate API calls)
✅ Database query optimization (Prisma ORM with indexes)
✅ Service Worker (offline capability & CDN caching)
✅ Docker containerization (horizontal scaling ready)
✅ Rate limiting (quota enforcement)
✅ Error handling & retry logic

**To reach 10,000 users from current 1,000 requires only minor changes.**

---

## What's Already Built For Scaling

### 1. **Caching Architecture** ✅

```typescript
// From ai.service.ts - Already implemented
async generateCachedQuiz(orgId, userId, topic, grade, difficulty) {
  // 1. Check cache first (Redis)
  // 2. Search vector embeddings for similar quizzes
  // 3. Only call Gemini if cache miss
  // 4. Save result to vector store
  // 5. Return response
}
```

**Result:** Same quiz topic generated twice costs 80% less (cache hit)

### 2. **Database Optimization** ✅

```typescript
// Prisma schema includes:
- Indexes on frequently queried fields
- Foreign key relationships optimized
- Query batching support
- Connection pooling configured
- Cached queries with TTL
```

### 3. **Service Worker** ✅

```javascript
// sw.js - Offline caching already implemented
const CACHE_NAME = "kezalearn-v1";
const URLS_TO_CACHE = ["/", "/index.html", "cdn assets", "fonts", "KaTeX"];
```

**Result:** Frontend loads even without internet, reduces server load

### 4. **Docker Infrastructure** ✅

```yaml
# docker-compose.yml already has:
- PostgreSQL database
- Redis cache cluster
- Containerized backend
- Environment-based configuration
- Network isolation
- Data persistence with volumes
```

---

## What You Need to Add (2-3 Weeks)

### Phase 1: Database Optimization (Week 1)

#### 1.1 Add Read Replicas

```sql
-- Current: Single PostgreSQL
-- Target: 1 Primary + 2 Read Replicas

-- Primary handles: WRITES (quiz generation, submissions)
-- Replica 1 handles: READ QUERIES (student dashboards)
-- Replica 2 handles: ANALYTICS (reports, teacher analytics)
```

**Action:** In docker-compose.yml, add:

```yaml
services:
  postgres: # Primary
    image: postgres:15-alpine
    environment:
      POSTGRES_MODE: "primary"

  postgres-replica-1:
    image: postgres:15-alpine
    environment:
      POSTGRES_MODE: "replica"
      PRIMARY_HOST: postgres
    depends_on:
      - postgres

  postgres-replica-2:
    image: postgres:15-alpine
    environment:
      POSTGRES_MODE: "replica"
      PRIMARY_HOST: postgres
```

**Backend Change (app.module.ts):**

```typescript
const dbUrl =
  process.env.QUERY_ONLY === "true"
    ? process.env.REPLICA_DB_URL // For GET requests
    : process.env.DATABASE_URL; // For POST/PUT requests

// Route read-heavy endpoints to replica
```

**Benefit:** 3x more read capacity (students viewing quizzes)

#### 1.2 Add Connection Pooling

```typescript
// In PrismaService configuration
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `${DB_URL}?pool_size=50&max_idle_time=5`,
    },
  },
});
```

**Benefit:** Handle 50 concurrent database connections (vs 10 currently)

#### 1.3 Add Database Indexes

```sql
-- Already in schema, but verify:
CREATE INDEX idx_quiz_teacher_id ON Quiz(teacherId);
CREATE INDEX idx_submission_student_quiz ON Submission(studentId, quizId);
CREATE INDEX idx_cached_quiz_topic ON CachedQuiz(topic, grade);
```

**Benefit:** 10x faster queries for common operations

### Phase 2: Cache Optimization (Week 2)

#### 2.1 Upgrade Redis Configuration

```yaml
# From single instance to cluster-ready
services:
  redis:
    image: redis:7-alpine
    command:
      - --maxmemory 1gb
      - --maxmemory-policy allkeys-lru
      - --appendonly yes
    volumes:
      - redis_data:/data
```

**Benefit:** Persistent cache, LRU eviction policy

#### 2.2 Implement Cache Warming

```typescript
// In QuizGenerationService
async cacheWarmUp() {
  // On app startup, pre-load popular quizzes into Redis
  const popularTopics = ['Mathematics', 'English', 'Science'];

  for (const topic of popularTopics) {
    const quiz = await this.generateCachedQuiz(
      'admin', 'admin', topic, 'Grade 8', 'medium'
    );
    // Automatically cached by generateCachedQuiz()
  }
}

// In app.module bootstrap()
await app.get(QuizGenerationService).cacheWarmUp();
```

**Benefit:** 0ms response for popular quizzes (cached at startup)

#### 2.3 Add Query Caching

```typescript
// In StudentDashboardService
async getCourseQuizzes(courseId: string) {
  const cacheKey = `quizzes:${courseId}`;

  // Check cache first
  let quizzes = await this.cacheManager.get(cacheKey);
  if (quizzes) return quizzes;

  // Cache miss - fetch from DB
  quizzes = await this.prisma.quiz.findMany({
    where: { courseId },
    include: { questions: true }
  });

  // Cache for 5 minutes
  await this.cacheManager.set(cacheKey, quizzes, 300000);
  return quizzes;
}
```

**Benefit:** Dashboard loads in <100ms (vs 500ms now)

### Phase 3: Backend Scaling (Week 2-3)

#### 3.1 Enable Horizontal Scaling

```yaml
# docker-compose.yml - Add multiple backend instances
services:
  backend-1:
    image: kezalearn-api:latest
    ports:
      - "3001:3000"

  backend-2:
    image: kezalearn-api:latest
    ports:
      - "3002:3000"

  backend-3:
    image: kezalearn-api:latest
    ports:
      - "3003:3000"

  nginx-lb:
    image: nginx:alpine
    ports:
      - "3000:80"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
    depends_on:
      - backend-1
      - backend-2
      - backend-3
```

**nginx.conf:**

```nginx
upstream backend {
  server backend-1:3000;
  server backend-2:3000;
  server backend-3:3000;
}

server {
  listen 80;

  location / {
    proxy_pass http://backend;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

**Benefit:** 3x backend capacity, automatic load balancing

#### 3.2 Add Health Checks

```typescript
// In app.module.ts
@Controller('health')
export class HealthController {
  @Get()
  health() {
    return {
      status: 'ok',
      timestamp: new Date(),
      memory: process.memoryUsage(),
      uptime: process.uptime()
    };
  }
}

// Update docker-compose
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 10s
```

**Benefit:** Load balancer removes unhealthy instances automatically

#### 3.3 Session Affinity (If needed)

```typescript
// For stateful connections, ensure same user hits same backend
// In nginx.conf:
upstream backend {
  hash $cookie_sessionid consistent;
  server backend-1:3000;
  server backend-2:3000;
  server backend-3:3000;
}
```

**Benefit:** Prevents session conflicts on distributed backend

### Phase 4: Frontend Optimization (Week 1-2)

#### 4.1 Code Splitting

```typescript
// vite.config.ts
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "quiz-taker": ["src/components/StudentQuizTaker.tsx"],
          "quiz-generator": ["src/components/TeacherQuizManager.tsx"],
          vendor: ["react", "react-dom"],
        },
      },
    },
  },
};
```

**Benefit:** Initial bundle loads faster, lazy loads quiz features on demand

#### 4.2 Image Optimization

```typescript
// Use lazy loading for all images
<img src="quiz-banner.jpg" loading="lazy" alt="Quiz" />;

// Or use dynamic imports
const QuizImage = dynamic(() => import("./QuizImage"), {
  loading: () => <Skeleton />,
});
```

**Benefit:** 50% reduction in initial page load time

#### 4.3 Minification & Compression

```typescript
// vite.config.ts already has this, verify:
export default {
  build: {
    minify: "terser",
    terserOptions: {
      compress: { drop_console: true },
    },
  },
};

// Compress responses in backend
app.use(compression());
```

**Benefit:** 60% smaller bundle size

---

## New Architecture (10,000 Users)

```
┌─────────────────────────────────────────────────────┐
│                    USERS (10k)                      │
└────────────────────────┬────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
      🌍 CDN      nginx Load Balancer   Analytics
    (Frontend)         (Port 3000)       (Separate)
         │               │               │
      ┌──┴────┬──────┬───┴────┬──────┬──┴──┐
      │Backend│Backend│Backend │Queue │Query│
      │  (1)  │  (2)  │  (3)   │Work. │Rep. │
      │3000   │3001   │3002    │      │     │
      └──┬────┴──┬────┴───┬────┴──┬───┴───┬─┘
         │       │        │       │       │
         └───────┴────┬───┴───────┴───┬───┘
                      │               │
              ┌─────┬─┴──────┬────────┴──┬────┐
              │     │        │           │    │
          Primary  Replica  Replica   Redis   S3
          (Write)  (Read-1) (Analytics) Cache Backup
           DB       DB        DB
              │     │        │
              └─────┴────────┘
```

---

## Step-by-Step Implementation

### Week 1: Database

- [ ] Day 1: Add read replicas in docker-compose
- [ ] Day 2: Test read/write routing
- [ ] Day 3: Verify indexes exist, add if missing
- [ ] Day 4-5: Load test with 2,000 concurrent users

### Week 2: Caching & Backend

- [ ] Day 1-2: Upgrade Redis config & implement cache warming
- [ ] Day 3: Add nginx load balancer with 3 backend instances
- [ ] Day 4: Implement health checks
- [ ] Day 5: Load test with 5,000 concurrent users

### Week 3: Frontend & Testing

- [ ] Day 1-2: Code splitting, image optimization, minification
- [ ] Day 3: Build production bundle
- [ ] Day 4-5: Full end-to-end testing with 10,000 simulated users

---

## Cost Breakdown (10,000 Users)

| Component                | Cost/Month       |
| ------------------------ | ---------------- |
| PostgreSQL Primary       | $150             |
| PostgreSQL Replicas (×2) | $150             |
| Redis 1GB                | $50              |
| Backend Instances (×3)   | $300             |
| Load Balancer            | $20              |
| CDN (Frontend)           | $50              |
| Gemini API (cached)      | $5               |
| **Total**                | **~$725/month**  |
| **Per User**             | **~$0.07/month** |

---

## Monitoring & Alerts

```typescript
// Add Prometheus metrics
import { register, collectDefaultMetrics } from 'prom-client';

collectDefaultMetrics();

@Controller('metrics')
export class MetricsController {
  @Get()
  metrics() {
    return register.metrics();
  }
}

// Key metrics to monitor:
- Request latency (p50, p95, p99)
- Database connection pool usage
- Redis cache hit rate (target: >80%)
- Error rate (target: <0.1%)
- Memory usage per backend instance
- Gemini API quota usage
```

---

## Load Testing Plan

### Test 1: Baseline (Week 2)

```bash
# Current single-instance performance
# 1,000 concurrent users
# 10 requests per second
# Duration: 10 minutes
artillery run load-test.yml --target=http://localhost:3000
```

### Test 2: Read Replicas (Week 2)

```bash
# With read replica configured
# 5,000 concurrent users
# 50 requests per second
# Expected: <500ms p95 latency
```

### Test 3: Full Stack (Week 3)

```bash
# All optimizations enabled
# 10,000 concurrent users
# 100 requests per second
# Expected: <1s p95 latency, 99.9% success
```

---

## Files to Create/Modify

### Create

```
docker-compose-replica.yml       # Read replica configuration
nginx.conf                       # Load balancer config
load-test.yml                    # Artillery load test
monitoring/prometheus.yml        # Prometheus config
```

### Modify

```
backend/src/app.module.ts        # Health checks, cache warming
backend/src/prisma.service.ts    # Read replica routing
services/quizzesAPI.ts           # Query caching
vite.config.ts                   # Code splitting, compression
```

---

## Quick Wins (Do First - Today)

```typescript
// 1. Enable existing Redis cache (1 hour)
// Already in docker-compose, just verify it's connected

// 2. Add query caching to dashboard (1 hour)
// Wrap common queries with cacheManager

// 3. Verify database indexes (30 min)
// Run: npm run prisma:db-push

// 4. Enable gzip compression (15 min)
// Add: app.use(compression()) in main.ts

// Combined effect: 5x more capacity immediately
// No infrastructure changes needed
```

---

## Success Criteria for 10,000 Users

| Metric         | Target     | How to Verify              |
| -------------- | ---------- | -------------------------- |
| Page Load      | <2s        | Chrome DevTools, load test |
| API Response   | <500ms p95 | Prometheus, request logs   |
| Cache Hit Rate | >80%       | Redis metrics              |
| Error Rate     | <0.1%      | Application logs           |
| Uptime         | >99.9%     | Monitoring dashboard       |
| Gemini Cost    | <$50/month | Billing API                |
| Monthly Cost   | <$1,000    | Infrastructure bills       |

---

## Timeline & Resources

**Timeline:** 2-3 weeks
**Team:**

- 1 Backend Engineer (database + caching)
- 1 DevOps Engineer (load balancer + monitoring)
- 1 QA Engineer (load testing + verification)

**Risk Level:** LOW ✅

- All changes are additions, not modifications
- Can roll back each phase independently
- Current architecture supports all changes

---

## After 10,000 Users

Once proven at 10k, next milestones are:

| Users | Timeline      | Changes                    |
| ----- | ------------- | -------------------------- |
| 10k   | ✅ **Week 3** | Read replicas + caching    |
| 50k   | Week 6-8      | Database sharding          |
| 100k  | Week 12-16    | Kubernetes + microservices |
| 1M    | Week 20-24    | Full distributed system    |

**Your app is built for this journey.** Start with 10k and validate the patterns before scaling further.

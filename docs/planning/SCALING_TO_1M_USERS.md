> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# Million User Scaling Analysis

**Current Capacity vs. Target:** 1,000 users → 1,000,000 users (1000x scale)
**Assessment Date:** January 10, 2026

---

## Executive Summary

**Can it handle 1 million users?** ⚠️ **NO - Not in current architecture**

**Time to Scale:** 4-6 weeks of engineering + infrastructure setup
**Cost Increase:** ~300x increase ($1.40/month → $420/month baseline)
**Feasibility:** ✅ **Yes, with proper scaling strategy**

---

## Current Architecture Limits

### What Works Now (1,000 users)

```
✅ Single NestJS backend instance
✅ Single PostgreSQL database instance
✅ Single Redis cache instance
✅ Single Vite frontend build
✅ Gemini API calls per-user
✅ ~100-500 concurrent users
✅ <500ms response time
✅ ~50MB memory per instance
```

### Bottlenecks at 1M Users

#### 1. **Database Layer** 🔴 CRITICAL

**Current:** Single PostgreSQL server (AWS RDS small)

```
Limit: ~1,000 connections max
Problem: 50,000 concurrent users = 50-100k connections needed
Solution: Database sharding + read replicas
Estimated instances: 20-30 database shards
```

#### 2. **Backend Compute** 🔴 CRITICAL

**Current:** Single NestJS container (2GB RAM, 1 CPU)

```
Memory per request: ~2-5MB
50k concurrent × 5MB = 250GB needed
Connections: 50k concurrent × 4 connections/user = 200k connections
Solution: Kubernetes cluster with horizontal scaling
Estimated: 100-200 backend pods across multiple regions
```

#### 3. **API Rate Limiting** 🔴 CRITICAL

**Current:** 10 requests/second per user

```
1M users × 10 req/s = 10,000,000 req/s baseline
Real peak (5% online × 50 req/hour avg) = 70k req/s
Load balancer limit: 100k req/s per instance
Solution: Load balancing across 5-10 API gateways
```

#### 4. **Gemini API Cost** 🔴 CRITICAL COST DRIVER

**Current:** $0.003 per quiz generation (with cache)

```
100 teachers × 3 topics = 300 quizzes/month = $0.90
With 100k teachers: 100k × 3 = 300k quizzes × $0.003 = $900/month
PLUS student grading: 900k × 5 submissions × $0.0005 = $2,250/month
Total Gemini cost: ~$3,150/month (PLUS infrastructure)

At 10% error rate requiring regeneration: $3,465/month
```

#### 5. **Cache Coherency** 🟡 CONCERN

**Current:** Single Redis instance

```
Data: 50k concurrent quizzes cached = 5-10GB
Eviction: Cache full every 30 seconds
Solution: Redis Cluster with 5-10 nodes
Estimated: 100GB total Redis capacity
```

#### 6. **Frontend Delivery** 🟡 CONCERN

**Current:** Single server delivery

```
1M active users × 2 MB app bundle = 2TB/day bandwidth
CDN provider cost: $0.085/GB = $170/day = $5,100/month
Solution: Multi-region CDN with edge caching
```

#### 7. **WebSocket Connections** 🟡 CONCERN (if using real-time)

**Current:** Not implemented

```
50k concurrent × persistent connection = 50k open sockets
Per server limit: 65k sockets max
Solution: Socket.io with Redis adapter, multiple instances
```

---

## Scaling Architecture for 1M Users

### Phase 1: Infrastructure (Weeks 1-2)

```
FROM:                          TO:
┌─────────────┐               ┌──────────────────────────────┐
│ NestJS (1)  │               │ Kubernetes Cluster (100 pods) │
│ PostgreSQL  │     ===>      │ - 40% compute pods          │
│ Redis       │               │ - 20% cache pods            │
│ Single CDN  │               │ - 20% queue workers         │
└─────────────┘               │ - 20% API gateway           │
                              └──────────────────────────────┘
```

**Infrastructure Breakdown:**

| Component     | Current    | 1M Users                  | Notes                         |
| ------------- | ---------- | ------------------------- | ----------------------------- |
| Backend Pods  | 1          | 40-50                     | 4x redundancy for HA          |
| PostgreSQL    | 1 instance | 20-30 shards + 5 replicas | Sharded by teacher_id         |
| Redis Cluster | 1 instance | 10 nodes                  | Cluster mode with persistence |
| Cache Pods    | 0          | 15-20                     | Distributed caching layer     |
| API Gateway   | 0          | 5-10                      | Kong/NGINX load balancing     |
| Queue Workers | 0          | 20-30                     | For async quiz generation     |
| Message Queue | 0          | 1 cluster                 | RabbitMQ for async jobs       |
| Search Index  | 0          | 1                         | Elasticsearch for analytics   |
| Logging       | 0          | 1 cluster                 | ELK stack or DataDog          |
| Monitoring    | 0          | 1 cluster                 | Prometheus + Grafana          |

### Phase 2: Database Sharding (Weeks 2-3)

```sql
-- Shard Strategy: By teacher_id (consistent hashing)
Shard 0:  teacher_id % 30 = 0  (teacher_id: 0, 30, 60...)
Shard 1:  teacher_id % 30 = 1  (teacher_id: 1, 31, 61...)
...
Shard 29: teacher_id % 30 = 29 (teacher_id: 29, 59, 89...)

-- Each shard handles:
- 3,333 teachers
- 30,000 quizzes
- 300,000 student submissions
- Can handle 10k concurrent connections
```

**Database Topology:**

```
Primary (Shard 0)  ──┬──> Replica 1
                     ├──> Replica 2
                     └──> Replica 3 (analytics)

Primary (Shard 1)  ──┬──> Replica 1
                     ├──> Replica 2
                     └──> Replica 3

... (Total: 30 primary shards × 4 instances each = 120 DB instances)
```

### Phase 3: Caching Strategy (Week 3)

```
Layer 1: Local Cache (Each backend pod)
  - In-memory cache for hot data
  - 500MB per pod × 40 pods = 20GB total
  - TTL: 5 minutes

Layer 2: Distributed Cache (Redis Cluster)
  - Vector embeddings for quizzes
  - Student answer patterns
  - Session tokens
  - 10 nodes × 10GB each = 100GB
  - TTL: 24 hours

Layer 3: CDN Cache (CloudFlare/CloudFront)
  - Frontend static assets
  - Immutable content (quiz templates)
  - API responses (cacheable endpoints)
  - Geographic distribution: 6 regions
```

### Phase 4: API Gateway & Load Balancing (Week 4)

```
Internet
   ↓
┌─────────────────────────────┐
│  Global Load Balancer       │ (Route53 / Traffic Manager)
│  - DNS failover             │
│  - Geo-routing to nearest   │
│  - Health checks            │
└────┬──────┬──────┬──────┬───┘
     │      │      │      │
Region: US   EU   APAC   US-West
   ↓        ↓      ↓      ↓
┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
│ ALB  │ │ ALB  │ │ ALB  │ │ ALB  │
│ +10  │ │ +8   │ │ +12  │ │ +8   │ (pods per region)
│ pods │ │ pods │ │ pods │ │ pods │
└──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘
```

**Rate Limiting Per Region:**

- 500 req/sec per API Gateway
- 10 gateways × 500 = 5,000 req/sec capacity
- Peak demand: 70k req/s → **Need 14 gateways** or add queuing

### Phase 5: Async Quiz Generation (Week 4)

```
Teacher clicks "Generate Quiz"
           ↓
  ┌─────────────────┐
  │  API Endpoint   │ (Fast response: <500ms)
  │  - Validate     │
  │  - Check quota  │
  │  - Queue job    │
  └────────┬────────┘
           ↓
    ┌──────────────┐
    │ Message Queue│ (RabbitMQ cluster)
    │ - Quiz jobs  │
    │ - Priority   │
    └────────┬─────┘
             ↓
    ┌──────────────────┐
    │ Worker Pool (30) │
    │ - Call Gemini   │
    │ - Cache result  │
    │ - Store DB      │
    └────────┬─────────┘
             ↓
    Teacher notified (WebSocket)
    Result available in dashboard
```

---

## Performance Projections

### Response Time Targets (1M users)

| Operation     | Current | 1M Users | Target  |
| ------------- | ------- | -------- | ------- |
| Page load     | 200ms   | 350ms    | <500ms  |
| Login         | 150ms   | 250ms    | <300ms  |
| View quizzes  | 100ms   | 200ms    | <300ms  |
| Generate quiz | 3000ms  | 2500ms\* | <2000ms |
| Submit answer | 50ms    | 150ms    | <200ms  |
| Grade answer  | 100ms   | 500ms    | <1000ms |

\*Faster with queuing + caching

### Throughput Capacity

```
Current:        1M Users:
100 req/s       70,000 req/s (peak 5%)
500 concurrent  50,000 concurrent
4 req/user/hour 50+ req/user/hour (with cache hits)
```

### Database Performance

```
Queries/sec (total):
- Current: 100 queries/sec
- 1M Users: 1,000 queries/sec (with 30 shards)
- Per shard: ~33 queries/sec (easily handled)

Disk I/O:
- Current: 10 IOPS
- 1M Users: 500 IOPS (distributed)
- Per shard: ~16 IOPS (SSD handles 3000+ IOPS)
```

---

## Cost Analysis

### Monthly Infrastructure Costs (1M Users)

```
COMPUTE:
├─ Kubernetes Cluster (40-50 pods)        $15,000/month
├─ RDS PostgreSQL (30 shards × $500)      $15,000/month
├─ Redis Cluster (10 nodes)               $3,000/month
├─ Load Balancers (5 ALBs)                $1,500/month
├─ API Gateway (Kong/NGINX)               $2,000/month
├─ Message Queue (RabbitMQ)               $1,000/month
└─ Logging/Monitoring                     $2,000/month
   Subtotal: $39,500/month

NETWORK:
├─ Data transfer OUT (5TB/month)          $400/month
├─ CDN bandwidth (2TB/day)                $5,100/month
└─ Cross-region replication               $1,000/month
   Subtotal: $6,500/month

AI & SERVICES:
├─ Gemini API calls                       $3,150/month
├─ Backup storage (1TB)                   $250/month
└─ DNS/SSL certificates                   $100/month
   Subtotal: $3,500/month

TOTAL MONTHLY: $49,500/month (~$0.05 per user/month)
```

### Cost Comparison

| Metric         | Current | 1M Users | Cost/User |
| -------------- | ------- | -------- | --------- |
| Infrastructure | $50     | $39,500  | $0.0395   |
| AI Services    | $1.40   | $3,150   | $0.00315  |
| Total          | $51.40  | $42,650  | $0.04265  |

---

## Risks & Mitigation

### 🔴 Critical Risks

1. **Gemini API Rate Limits**

   - Limit: 10,000 requests/minute
   - 1M users worst case: 50k quizzes/hour = 833/min
   - Risk: Low (well under limit)
   - Mitigation: Queue system + cache (80% hit rate)

2. **Database Consistency**

   - Sharding introduces eventual consistency
   - Risk: Medium (quiz availability consistency)
   - Mitigation: Cache-aside pattern, conflict resolution

3. **Network Partition**

   - Region failure could isolate users
   - Risk: Medium
   - Mitigation: Multi-region failover, circuit breakers

4. **Cost Runaway**
   - Gemini API overcharges if cache fails
   - Risk: Medium
   - Mitigation: Strict quota enforcement, alerts at 80%

### 🟡 Medium Risks

5. **Hotspot Teachers**

   - 1% of teachers create 80% of quizzes
   - Risk: Single shard overload
   - Mitigation: Consistent hashing redistribution

6. **Cache Stampede**

   - If viral quiz cache expires, 50k simultaneous regenerations
   - Risk: Medium
   - Mitigation: Probabilistic early expiration

7. **WebSocket Connection Limits**
   - 50k open connections per server
   - Risk: Low (handled by Kubernetes)
   - Mitigation: Multiple socket servers + Redis Pub/Sub

---

## Implementation Timeline

| Phase               | Duration  | Tasks                                                   |
| ------------------- | --------- | ------------------------------------------------------- |
| **Planning**        | Week 1    | Architecture review, vendor selection, load test design |
| **Infrastructure**  | Weeks 2-3 | Cloud setup, Kubernetes, database sharding              |
| **Backend Changes** | Weeks 3-4 | Shard-aware ORM, cache layer, queue system              |
| **Testing**         | Weeks 4-5 | Load testing (100k → 1M users), failover tests          |
| **Gradual Rollout** | Weeks 5-6 | Canary deployment, monitoring, optimization             |
| **Stabilization**   | Week 6-8  | Performance tuning, cost optimization                   |

---

## Migration Path: Current → 1M Users

### Step 1: Prepare (Months 1-2)

```
1. Design sharding strategy
2. Implement shard-aware ORM layer
3. Set up monitoring/alerting
4. Create load testing framework
5. Document runbooks
```

### Step 2: Shadow Deployment (Month 3)

```
1. Deploy new infrastructure in parallel
2. Mirror production traffic (no changes written)
3. Compare performance metrics
4. Fix issues without affecting users
```

### Step 3: Gradual Migration (Months 4-6)

```
Month 4: Migrate 10% of data
         Monitor for issues
         Optimize if needed

Month 5: Migrate 50% of data
         Run both systems in parallel
         Validate consistency

Month 6: Migrate 100% of data
         Switch over cleanly
         Keep old system for rollback (1 week)
```

### Step 4: Optimization (Months 6-12)

```
Monthly performance reviews
Quarterly cost optimization
Continuous load testing
Update capacity models
```

---

## Quick Wins (Before Full Scaling)

**Can implement today to improve capacity:**

1. **Add Redis caching** (50% more users supported)

   - Effort: 1 day
   - Result: 5x faster repeated queries

2. **Implement database read replicas** (2x read capacity)

   - Effort: 2 days
   - Result: 3x more concurrent users

3. **Add background job queue** (faster API responses)

   - Effort: 3 days
   - Result: Can handle 10x quiz generation requests

4. **Enable query result caching** (10x faster dashboard)

   - Effort: 2 days
   - Result: Support 50k concurrent dashboard users

5. **Optimize Prisma queries** (2x query speed)
   - Effort: 3 days
   - Result: 2x more request capacity

**Combined effect: ~10-20x capacity with 1 week of work**
**New capacity: 10,000-20,000 concurrent users with current hardware**

---

## Recommendations

### For 1 Million Users: ✅ ACHIEVABLE

**Investment Required:** $49,500/month infrastructure + engineering costs
**Timeline:** 4-6 months of engineering work
**Success Probability:** 95% (standard cloud architecture, proven patterns)
**Team Size:** 6-8 engineers (2 backend, 2 DevOps, 2 DB, 1-2 QA)

### Decision Framework

| Users    | Action                          | Timeframe   |
| -------- | ------------------------------- | ----------- |
| 1k-5k    | Current architecture ✅         | Now         |
| 5k-50k   | Add quick wins + 1 DB replica   | 2 weeks     |
| 50k-500k | Full sharding + K8s             | 8-12 weeks  |
| 500k-1M  | Multi-region + advanced caching | 16-20 weeks |
| 1M+      | Microservices + edge computing  | 24+ weeks   |

---

## Conclusion

**1 Million users is achievable** with proper planning and infrastructure investment.

- ✅ Technical architecture is standard (battle-tested patterns)
- ✅ Cost is reasonable (~$0.05 per user/month for infrastructure)
- ✅ Timeline is feasible (4-6 months)
- ⚠️ Requires significant upfront engineering effort
- ⚠️ Need experienced DevOps/SRE team
- ⚠️ Gemini API costs grow linearly with users

**Start scaling when you reach 50k concurrent users** - don't wait until 1M hits the servers.

> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# Keza Learn Data Architecture v1.0

This document defines the hybrid data strategy for the Keza Learn platform. We utilize a **Unified Database Pattern** powered by **PostgreSQL (via Supabase)** to handle relational, polymorphic, and semantic data within a single ACID-compliant environment.

---

## 1. The Stack Selection

| Database Type | Choice | Role |
| :--- | :--- | :--- |
| **Relational (SQL)** | PostgreSQL | School structure, enrollments, and competency tracking. |
| **Document (NoSQL)** | Postgres JSONB | Dynamic AI tutor blocks and polymorphic lesson content. |
| **Vector Engine** | pgvector | Long-term "Student Memory" and semantic search. |
| **Edge Cache** | IndexedDB | Offline-first PWA state persistence. |

**Why this chosen stack?**
By using PostgreSQL as the core hub, we ensure **Referential Integrity** (e.g., an AI memory entry *must* belong to a real User ID) while retaining the flexibility of NoSQL and the intelligence of Vector DBs without the overhead of maintaining four separate services.

---

## 2. Core Relational Models (SQL)

We use **Prisma ORM** to enforce strict typing across our school hierarchies.

```prisma
// Users & Identity
model User {
  id             String    @id @default(uuid())
  email          String    @unique
  role           Role      @default(STUDENT)
  name           String
  grade          String?
  kezaCoins      Int       @default(0)
  masteryEntries TopicMastery[]
  enrollments    Enrollment[]
}

// Curriculum & Tracking
model TopicMastery {
  userId         String
  topicId        String
  score          Float     @default(0.0) // 0.0 - 1.0
  difficulty     Difficulty @default(BEGINNER)
  misconceptions String[]  // Array of IDs
  lastInteracted DateTime  @updatedAt
  user           User      @relation(fields: [userId], references: [id])
  @@id([userId, topicId])
}

model Enrollment {
  id             String    @id @default(uuid())
  studentId      String
  courseId       String
  status         String    @default("pending") // pending | approved
  user           User      @relation(fields: [studentId], references: [id])
}
```

---

## 3. Polymorphic Interactive Data (JSONB)

Instead of a rigid NoSQL collection, we use Postgres `JSONB` columns for data that Gemini AI generates or modifies frequently. This allows the AI to "invent" new interactive UI blocks without requiring database migrations.

### `TutorMessage.blocks`
Stores an array of specialized UI components.
```json
[
  { "type": "explanation", "content": "Let's factorize this." },
  { "type": "math", "content": "x^2 - 9" },
  { "type": "visual", "content": { "mode": "x-ray", "target": "x" } }
]
```

### `ModuleItem.quizData`
Stores varying question formats (MCQ, Fill-in-the-blank, Sketch).

---

## 4. Semantic Memory Layer (Vector)

We use the `pgvector` extension to perform RAG (Retrieval Augmented Generation) on student history.

| Table | Column | Type | Description |
| :--- | :--- | :--- | :--- |
| `Memory` | `embedding` | `vector(768)` | The semantic vector of a lesson summary. |
| `Memory` | `content` | `text` | The actual insight or misconception text. |
| `Memory` | `metadata` | `jsonb` | Stores `topic`, `sentiment`, and `bloom_level`. |

**Rule:** Before every AI tutor turn, the system queries the `Memory` table: 
`SELECT content FROM Memory WHERE userId = :id ORDER BY embedding <=> :query_vector LIMIT 3;`

---

## 5. Architectural Consistency Rules

1.  **ACID for Grades**: Competency updates and XP rewards *must* be wrapped in a transaction. A student cannot gain XP if the mastery update fails.
2.  **Idempotency Keys**: All client writes (offline-to-online) must include a client-generated UUID. The backend will reject duplicate writes based on this key.
3.  **PII Isolation**: All Vector embeddings are generated *after* redacting Personal Identifiable Information (PII) using the `SanitizerService`.
4.  **Offline Mirroring**: Only a subset of data (Curriculum and recent History) is stored in IndexedDB. Large files (Videos/PDFs) are managed via the browser's **Cache API**.

---
*Last Updated: DB Hardening Sprint*
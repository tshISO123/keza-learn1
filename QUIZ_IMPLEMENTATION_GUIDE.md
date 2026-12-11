> **NOTE.** The token-saving percentages below (for example "90%+" and "66%") are design-time estimates. They were not measured, and no cost or token benchmark exists in this repository.

---

# Quiz System Implementation: Complete Guide

## Overview

The new teacher-centered quiz system reduces API token usage by 90%+ by:

1. **Teacher generates quiz ONCE** (1 AI call per quiz)
2. **All students use same quiz** (100 students = 0 additional AI calls)
3. **AI only grades** (100 gradings = ~50% of generation cost)

---

## Implementation Checklist

### Backend Infrastructure

✅ **Prisma Schema** (`QUIZ_SCHEMA.prisma`)

- `Quiz` - Shared quiz created by teacher
- `QuizQuestion` - Individual questions within quiz
- `QuizAttempt` - Student's submission record
- `CachedQuiz` - Vector embeddings for reuse

✅ **Services**

- `QuizGenerationService` - Teacher generates quiz once
- `QuizGradingService` - AI grades submissions (marking only)
- `QuizManagementService` - CRUD + lifecycle (draft/publish/archive)
- `AssessmentModule` - NestJS module tying everything together

✅ **API Endpoints** (`quiz.controller.ts`)

```
POST   /quizzes                  → Generate quiz (teacher)
GET    /quizzes/course/:courseId → List course quizzes
GET    /quizzes/:quizId          → Fetch quiz (student)
PUT    /quizzes/:quizId          → Edit draft quiz (teacher)
POST   /quizzes/:quizId/publish  → Publish (teacher)
POST   /quizzes/:quizId/archive  → Archive (teacher)
DELETE /quizzes/:quizId          → Delete draft quiz (teacher)
POST   /quizzes/:quizId/submit   → Student submits answers
GET    /quizzes/:quizId/my-attempts → Student's history
GET    /quizzes/:quizId/class-performance → Teacher analytics
```

### Frontend Components

✅ **TeacherQuizManager** (`components/teacher/TeacherQuizManager.tsx`)

- Displays all course quizzes
- Generate new quiz form
- Quiz status management (Draft → Published → Archived)
- Question preview
- Quick actions (Publish, Delete)

✅ **StudentQuizTaker** (`components/student/StudentQuizTaker.tsx`)

- Displays quiz questions one by one
- MCQ and open-ended support
- Progress tracking
- Answer submission
- Results display with feedback

✅ **API Client** (`services/quizzesAPI.ts`)

- Frontend methods for all quiz endpoints
- Error handling
- Request/response mapping

---

## Integration Steps

### Step 1: Update Main App Module

**File:** `backend/src/app.module.ts`

Add `AssessmentModule` to imports:

```typescript
import { AssessmentModule } from "./assessment/assessment.module";

@Module({
  imports: [
    // ... existing modules
    AssessmentModule, // ADD THIS
  ],
})
export class AppModule {}
```

---

### Step 2: Update Prisma Schema

**File:** `backend/prisma/schema.prisma`

Add the quiz models from `QUIZ_SCHEMA.prisma` to your existing schema file.

Then run migrations:

```bash
npx prisma migrate dev --name add_quiz_system
npx prisma generate
```

---

### Step 3: Update Frontend API Client

**File:** `services/api.ts`

Import and add the quiz API:

```typescript
import { quizzesAPI } from "./quizzesAPI";

export const api = {
  // ... existing services
  quizzes: quizzesAPI,
};
```

---

### Step 4: Integrate Teacher Dashboard

**File:** `components/teacher/TeacherDashboard.tsx`

Add TeacherQuizManager tab:

```tsx
import { TeacherQuizManager } from "./TeacherQuizManager";

export const TeacherDashboard = () => {
  const [showQuizManager, setShowQuizManager] = useState(false);

  return (
    <>
      {/* Existing tabs */}
      <button onClick={() => setShowQuizManager(true)}>Manage Quizzes</button>

      {showQuizManager && (
        <TeacherQuizManager
          courseId={selectedCourse.id}
          grade={selectedCourse.grade}
          onClose={() => setShowQuizManager(false)}
        />
      )}
    </>
  );
};
```

---

### Step 5: Integrate Student Course View

**File:** `components/student/StudentCourseView.tsx`

Add quiz list and taking interface:

```tsx
import { StudentQuizTaker } from "./StudentQuizTaker";

export const StudentCourseView = ({ course, student, onBack }) => {
  const [availableQuizzes, setAvailableQuizzes] = useState([]);
  const [takingQuiz, setTakingQuiz] = useState(null);

  useEffect(() => {
    // Load published quizzes for this course
    api.quizzes
      .listForCourse(course.id)
      .then((quizzes) =>
        setAvailableQuizzes(quizzes.filter((q) => q.status === "published"))
      );
  }, [course.id]);

  if (takingQuiz) {
    return (
      <StudentQuizTaker
        quiz={takingQuiz}
        onComplete={(result) => {
          // Handle result...
          setTakingQuiz(null);
        }}
        onCancel={() => setTakingQuiz(null)}
      />
    );
  }

  return (
    <>
      {/* Existing course content */}

      {/* Add Available Quizzes Section */}
      <section>
        <h2>Available Quizzes</h2>
        {availableQuizzes.map((quiz) => (
          <div key={quiz.id}>
            <h3>{quiz.title}</h3>
            <p>
              {quiz.topic} • {quiz.difficulty}
            </p>
            <button
              onClick={() => {
                api.quizzes
                  .fetch(quiz.id)
                  .then((quizData) => setTakingQuiz(quizData));
              }}
            >
              Take Quiz
            </button>
          </div>
        ))}
      </section>
    </>
  );
};
```

---

### Step 6: Remove Old Quiz Generation

**File:** `components/student/PracticeGenerator.tsx`

This component currently generates quizzes on-demand (expensive).

**Action:** Either:

1. **Deprecate it** - Remove from student UI, keep for backward compatibility
2. **Modify it** - Have it show published teacher quizzes instead
3. **Keep both** - Maintain side-by-side during transition

For now, I recommend **deprecating it** (remove from StudentDashboard UI, but keep code).

---

### Step 7: Update Gemini Service

**File:** `services/gemini.ts`

The `generateQuiz()` method can remain, but now it's:

- Called ONLY by teachers (via TeacherQuizManager)
- NOT called per-student
- Results are shared

The grading is handled by `QuizGradingService` in the backend.

---

## Data Flow Diagrams

### Teacher Quiz Generation (ONCE)

```
Teacher: "Generate Quiz on Quadratic Equations"
↓
TeacherQuizManager Component
↓
API: POST /quizzes
↓
QuizGenerationService
├─ Check billing quota ✓
├─ Check vector cache (reuse if similar)
└─ If cache miss:
   ├─ Call Gemini API (~200 tokens)
   ├─ Get questions back
   └─ Save to cache
↓
Prisma:
├─ Create Quiz record (status: draft)
├─ Create QuizQuestion records (5 questions)
└─ Save answer key
↓
Return quiz to teacher (DRAFT status)
↓
Teacher reviews questions
↓
Teacher clicks "Publish"
↓
API: POST /quizzes/:id/publish
↓
Quiz status: draft → published
↓
All students see quiz in course
```

### Student Takes Quiz (FETCH ONLY)

```
Student: "I want to take Math Quiz"
↓
StudentQuizTaker Component
↓
API: GET /quizzes/:quizId
↓
QuizManagementService.getQuizForStudent()
├─ Fetch quiz + questions
├─ Strip answer key (NOT sent to student)
└─ Return questions only
↓
Questions display to student (NO AI CALL)
↓
Student answers all questions
↓
Student clicks "Submit"
↓
API: POST /quizzes/:quizId/submit
  Body: { courseId, answers: { 0: "Option B", 1: "42", ... } }
↓
QuizGradingService.gradeQuizSubmission()
├─ Create QuizAttempt record (pending)
├─ Call Gemini API ONLY for MARKING (~100 tokens, 50% cheaper)
├─ AI evaluates answers against key
├─ Update QuizAttempt with results
└─ Return feedback to student
↓
StudentQuizTaker displays results:
- Score (e.g., 16/20)
- Question-by-question feedback
- Mastery level update
- Recommended difficulty
↓
Student views results
```

### Key Cost Comparison

**Old System (Per-Student Generation):**

```
100 students × 5 quizzes = 500 quiz generations
500 × 200 tokens = 100,000 tokens
Plus: 500 gradings × 100 tokens = 50,000 tokens
TOTAL: 150,000 tokens
```

**New System (Teacher-Generated):**

```
5 teacher quiz generations = 1,000 tokens
100 students × 5 gradings = 50,000 tokens
TOTAL: 51,000 tokens
SAVINGS: 66% ✓
```

---

## File Structure

```
backend/src/assessment/
├─ assessment.module.ts              ✅ Module definition
├─ quiz.controller.ts                ✅ API endpoints
├─ quiz-generation.service.ts        ✅ Teacher quiz generation
├─ quiz-grading.service.ts           ✅ AI marking only
└─ quiz-management.service.ts        ✅ CRUD + lifecycle

components/
├─ teacher/
│  └─ TeacherQuizManager.tsx         ✅ Teacher UI
└─ student/
   └─ StudentQuizTaker.tsx            ✅ Student UI

services/
├─ quizzesAPI.ts                      ✅ Frontend API client
└─ api.ts                             [Update to include quizzesAPI]

QUIZ_SCHEMA.prisma                    ✅ Database schema additions
QUIZ_SYSTEM_REDESIGN.md               ✅ Architecture doc (this file)
```

---

## Testing Checklist

- [ ] Teacher can generate quiz
- [ ] Generated quiz appears in draft status
- [ ] Teacher can review questions
- [ ] Teacher can publish quiz
- [ ] Published quiz appears to students
- [ ] Student can fetch quiz (no AI call)
- [ ] Student can answer all question types
- [ ] Student can submit quiz
- [ ] AI grades submission (verify grading logic)
- [ ] Student sees results
- [ ] Class performance analytics for teacher
- [ ] Teacher can archive quiz
- [ ] Archived quiz not available to students
- [ ] Billing tracked correctly
- [ ] No per-student AI generation calls

---

## Migration from Old System

### Backward Compatibility

1. **Keep old code** - Don't delete PracticeGenerator
2. **Hide old UI** - Remove from StudentDashboard menus
3. **Support both** - Handle both old and new quiz types

### Data Migration

Old quiz data (in session):

- Won't automatically migrate
- Old quizzes remain playable but deprecated
- New quizzes use central Quiz model

---

## Future Enhancements

1. **Quiz Templates** - Pre-built quiz patterns
2. **Bulk Quiz Generation** - Create 10 quizzes at once
3. **Quiz Analytics** - Per-question performance tracking
4. **Adaptive Difficulty** - Adjust next quiz based on performance
5. **Multi-Teacher Collaboration** - Share quizzes between teachers
6. **Quiz Randomization** - Shuffle question order per student
7. **Time Limits** - Add timer to quiz
8. **Question Bank** - Reuse questions across quizzes
9. **Vector Embeddings** - Better quiz similarity detection

---

## Troubleshooting

### Issue: "Teacher quiz not showing to students"

**Check:**

- Quiz status is `published` (not `draft`)
- Student is enrolled in course
- StudentCourseView is checking `quizzes.listForCourse()`

### Issue: "Quiz generation errors"

**Check:**

- Billing quota available
- Gemini API key configured
- Network connectivity

### Issue: "Student answers not persisting"

**Check:**

- QuizAttempt record created
- Answers saved before grading
- Database connectivity

---

## Support

For questions on:

- **Architecture:** See QUIZ_SYSTEM_REDESIGN.md
- **API Endpoints:** See quiz.controller.ts
- **Frontend Components:** See TeacherQuizManager & StudentQuizTaker

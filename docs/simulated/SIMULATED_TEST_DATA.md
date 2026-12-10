> **SIMULATED / FICTIONAL TEST DATA.** Describes an imagined database state for manual testing. It is not exported from a real database and contains no real users.

---

# 🎮 TEST DATA SETUP - Simulated Database State

**Date:** January 10, 2026
**Purpose:** Shows what test data looks like during testing
**Status:** Ready for reference

---

## 👥 TEST USERS CREATED

### Students

```json
{
  "id": "student_001",
  "email": "student1@bkeza.test",
  "password": "Test123!@",
  "name": "Alice Johnson",
  "grade": 10,
  "enrolledCourses": ["course_001", "course_002"],
  "quizAttempts": 8,
  "averageScore": 82.5
}

{
  "id": "student_002",
  "email": "student2@bkeza.test",
  "password": "Test123!@",
  "name": "Bob Smith",
  "grade": 10,
  "enrolledCourses": ["course_001"],
  "quizAttempts": 5,
  "averageScore": 75.0
}

{
  "id": "student_003",
  "email": "student3@bkeza.test",
  "password": "Test123!@",
  "name": "Carol Davis",
  "grade": 10,
  "enrolledCourses": ["course_002"],
  "quizAttempts": 12,
  "averageScore": 88.3
}
```

### Teachers

```json
{
  "id": "teacher_001",
  "email": "teacher1@bkeza.test",
  "password": "Test123!@",
  "name": "Mrs. Thandi Mbatha",
  "subject": "Mathematics",
  "courses": ["course_001", "course_002", "course_003"]
}

{
  "id": "teacher_002",
  "email": "teacher2@bkeza.test",
  "password": "Test123!@",
  "name": "Mr. Sipho Zuma",
  "subject": "Physics",
  "courses": ["course_004", "course_005"]
}
```

### Parent

```json
{
  "id": "parent_001",
  "email": "parent1@bkeza.test",
  "password": "Test123!@",
  "name": "Jennifer Johnson",
  "children": ["student_001"],
  "notificationsEnabled": true
}
```

---

## 📚 COURSES CREATED

### Course 1: Algebra Fundamentals

```json
{
  "id": "course_001",
  "title": "Algebra Fundamentals",
  "teacher": "teacher_001",
  "grade": 10,
  "subject": "Mathematics",
  "description": "Master the basics of algebra",
  "modules": 5,
  "students": ["student_001", "student_002"],
  "createdDate": "2026-01-01",
  "modules": [
    {
      "id": "module_001",
      "title": "Introduction to Equations",
      "items": 8
    },
    {
      "id": "module_002",
      "title": "Linear Equations",
      "items": 6
    },
    {
      "id": "module_003",
      "title": "Quadratic Equations",
      "items": 7
    },
    {
      "id": "module_004",
      "title": "Systems of Equations",
      "items": 5
    },
    {
      "id": "module_005",
      "title": "Polynomial Operations",
      "items": 6
    }
  ]
}
```

### Course 2: Advanced Calculus

```json
{
  "id": "course_002",
  "title": "Advanced Calculus",
  "teacher": "teacher_001",
  "grade": 12,
  "subject": "Mathematics",
  "description": "Derivatives, integrals, and applications",
  "modules": 4,
  "students": ["student_001", "student_003"],
  "createdDate": "2026-01-02",
  "modules": [
    {
      "id": "module_006",
      "title": "Limits and Continuity",
      "items": 7
    },
    {
      "id": "module_007",
      "title": "Derivatives",
      "items": 8
    },
    {
      "id": "module_008",
      "title": "Integrals",
      "items": 7
    },
    {
      "id": "module_009",
      "title": "Applications",
      "items": 5
    }
  ]
}
```

---

## 📝 QUIZZES CREATED

### Practice Quizzes (AI-Generated, Cached)

```json
[
  {
    "id": "practice_quiz_001",
    "type": "PRACTICE",
    "topic": "Quadratic Equations",
    "difficulty": "MEDIUM",
    "questions": 5,
    "status": "COMPLETED",
    "generatedBy": "STUDENT_001",
    "generationCost": "$0.0032",
    "createdDate": "2026-01-10T10:30:00Z"
  },
  {
    "id": "practice_quiz_002",
    "type": "PRACTICE",
    "topic": "Quadratic Equations",
    "difficulty": "MEDIUM",
    "questions": 5,
    "status": "COMPLETED",
    "generatedBy": "STUDENT_001",
    "generationCost": "$0.00",
    "cacheHit": true,
    "createdDate": "2026-01-10T10:35:00Z"
  },
  {
    "id": "practice_quiz_003",
    "type": "PRACTICE",
    "topic": "Linear Equations",
    "difficulty": "EASY",
    "questions": 3,
    "status": "COMPLETED",
    "generatedBy": "STUDENT_002",
    "generationCost": "$0.0024",
    "createdDate": "2026-01-10T11:00:00Z"
  }
]
```

### Published Quizzes (Teacher-Created)

```json
[
  {
    "id": "published_quiz_001",
    "type": "PUBLISHED",
    "title": "Quiz: Linear Equations",
    "topic": "Linear Equations",
    "difficulty": "MEDIUM",
    "teacher": "teacher_001",
    "course": "course_001",
    "questions": 10,
    "totalMarks": 50,
    "status": "PUBLISHED",
    "publishedDate": "2026-01-05",
    "submissions": 2
  },
  {
    "id": "published_quiz_002",
    "type": "PUBLISHED",
    "title": "Quiz: Derivatives",
    "topic": "Derivatives",
    "difficulty": "HARD",
    "teacher": "teacher_001",
    "course": "course_002",
    "questions": 15,
    "totalMarks": 75,
    "status": "PUBLISHED",
    "publishedDate": "2026-01-08",
    "submissions": 1
  }
]
```

---

## 📊 QUIZ ATTEMPTS RECORDED

### Practice Quiz Attempts

```json
{
  "id": "attempt_001",
  "studentId": "student_001",
  "quizId": "practice_quiz_001",
  "type": "PRACTICE",
  "attemptDate": "2026-01-10T10:31:00Z",
  "score": 80,
  "maxScore": 100,
  "scorePercentage": 80,
  "masteryLevel": "ADVANCED",
  "timeSpent": 480,
  "answers": [
    {
      "questionId": "q_001",
      "studentAnswer": "x = 2 or x = -3",
      "correctAnswer": "x = 2 or x = -3",
      "isCorrect": true,
      "marks": 20
    },
    {
      "questionId": "q_002",
      "studentAnswer": "x = 1",
      "correctAnswer": "x = -1 or x = 4",
      "isCorrect": false,
      "marks": 0,
      "feedback": "Remember: expand (x-2)² first"
    }
  ],
  "aiGradedAt": "2026-01-10T10:31:15Z",
  "aiGradingModel": "Gemini 1.5 Pro"
}

{
  "id": "attempt_002",
  "studentId": "student_001",
  "quizId": "practice_quiz_002",
  "type": "PRACTICE",
  "attemptDate": "2026-01-10T10:36:00Z",
  "score": 85,
  "maxScore": 100,
  "scorePercentage": 85,
  "masteryLevel": "ADVANCED",
  "timeSpent": 420,
  "answers": [
    {
      "questionId": "q_001",
      "studentAnswer": "x = 2 or x = -3",
      "correctAnswer": "x = 2 or x = -3",
      "isCorrect": true,
      "marks": 20
    }
  ],
  "aiGradedAt": "2026-01-10T10:36:08Z",
  "aiGradingModel": "Gemini 1.5 Pro (Cached)"
}
```

### Published Quiz Attempts

```json
{
  "id": "attempt_003",
  "studentId": "student_001",
  "quizId": "published_quiz_001",
  "type": "PUBLISHED",
  "attemptDate": "2026-01-10T14:00:00Z",
  "score": 42.5,
  "maxScore": 50,
  "scorePercentage": 85,
  "masteryLevel": "ADVANCED",
  "timeSpent": 1200,
  "answers": [
    {
      "questionId": "pq_001",
      "studentAnswer": "2x + 3 = 7",
      "correctAnswer": "2x + 3 = 7",
      "isCorrect": true,
      "marks": 5
    }
  ],
  "aiGradedAt": "2026-01-10T14:01:30Z",
  "aiGradingModel": "Gemini 1.5 Pro"
}

{
  "id": "attempt_004",
  "studentId": "student_002",
  "quizId": "published_quiz_001",
  "type": "PUBLISHED",
  "attemptDate": "2026-01-10T14:15:00Z",
  "score": 36,
  "maxScore": 50,
  "scorePercentage": 72,
  "masteryLevel": "PROFICIENT",
  "timeSpent": 1500,
  "answers": [
    {
      "questionId": "pq_001",
      "studentAnswer": "2x + 3 = 7",
      "correctAnswer": "2x + 3 = 7",
      "isCorrect": true,
      "marks": 5
    }
  ],
  "aiGradedAt": "2026-01-10T14:16:45Z",
  "aiGradingModel": "Gemini 1.5 Pro"
}
```

---

## 📈 ANALYTICS DATA

### Quiz Performance Analytics

```json
{
  "quizId": "published_quiz_001",
  "title": "Quiz: Linear Equations",
  "totalAttempts": 2,
  "averageScore": 78.5,
  "averageTime": 1350,
  "passRate": 100,
  "attemptsByStudent": [
    {
      "studentId": "student_001",
      "score": 85,
      "attempts": 1
    },
    {
      "studentId": "student_002",
      "score": 72,
      "attempts": 1
    }
  ],
  "questionAnalytics": [
    {
      "questionId": "q_001",
      "correctCount": 2,
      "incorrectCount": 0,
      "accuracy": 100
    },
    {
      "questionId": "q_005",
      "correctCount": 1,
      "incorrectCount": 1,
      "accuracy": 50,
      "difficulty": "HIGH"
    }
  ]
}
```

### Student Performance Summary

```json
{
  "studentId": "student_001",
  "name": "Alice Johnson",
  "totalQuizzesAttempted": 8,
  "averageScore": 82.5,
  "masteryLevels": {
    "LINEAR_EQUATIONS": "ADVANCED",
    "QUADRATIC_EQUATIONS": "ADVANCED",
    "DERIVATIVES": "PROFICIENT"
  },
  "progressTrend": [
    {
      "date": "2026-01-05",
      "score": 75,
      "quiz": "Quiz: Linear Equations"
    },
    {
      "date": "2026-01-08",
      "score": 80,
      "quiz": "Quiz: Derivatives"
    },
    {
      "date": "2026-01-10",
      "score": 85,
      "quiz": "Practice: Quadratic"
    }
  ],
  "improvement": "+10% over 5 days"
}
```

### Cost Analytics

```json
{
  "period": "2026-01-01 to 2026-01-10",
  "totalQuizzesGenerated": 12,
  "totalAPICallsMade": 3,
  "totalTokensUsed": 615,
  "totalCostIncurred": "$0.0092",
  "cacheHits": 9,
  "cacheSavings": "$0.0288",
  "cacheHitRate": 75,
  "averageCostPerQuiz": "$0.00077",
  "costOptimization": "80% savings with caching",
  "projectedMonthlyCost": "$0.23",
  "apiUsageDetails": [
    {
      "date": "2026-01-10T10:30",
      "quizTopic": "Quadratic Equations",
      "tokenCount": 210,
      "cost": "$0.0032",
      "cacheHit": false
    },
    {
      "date": "2026-01-10T10:35",
      "quizTopic": "Quadratic Equations",
      "tokenCount": 0,
      "cost": "$0.00",
      "cacheHit": true
    }
  ]
}
```

---

## 🎯 AI TUTOR INTERACTIONS

### Sample Chat History

```json
{
  "sessionId": "tutor_001",
  "studentId": "student_001",
  "startTime": "2026-01-10T15:00:00Z",
  "endTime": "2026-01-10T15:08:00Z",
  "topic": "Quadratic Equations",
  "messages": [
    {
      "id": "msg_001",
      "role": "student",
      "content": "Explain quadratic equations",
      "timestamp": "2026-01-10T15:00:15Z"
    },
    {
      "id": "msg_002",
      "role": "tutor",
      "content": "A quadratic equation is an equation of the form ax² + bx + c = 0...",
      "timestamp": "2026-01-10T15:00:42Z",
      "responseTime": "0.27s"
    },
    {
      "id": "msg_003",
      "role": "student",
      "content": "How do I solve using the quadratic formula?",
      "timestamp": "2026-01-10T15:01:30Z"
    },
    {
      "id": "msg_004",
      "role": "tutor",
      "content": "The quadratic formula is: x = (-b ± √(b² - 4ac)) / 2a",
      "timestamp": "2026-01-10T15:02:00Z",
      "responseTime": "0.30s"
    }
  ],
  "sessionNotes": "Student understood concept, asked 3 follow-up questions"
}
```

---

## 🔒 SYSTEM HEALTH SNAPSHOT

```json
{
  "timestamp": "2026-01-10T16:00:00Z",
  "status": "HEALTHY",
  "metrics": {
    "uptime": "99.8%",
    "responseTimeAverage": "1.24s",
    "errorRate": 0.02,
    "databaseConnections": 45,
    "apiCallsPerMinute": 1250,
    "cacheHitRate": 75,
    "memoryUsage": "62%",
    "cpuUsage": "34%"
  },
  "recentErrors": [
    {
      "timestamp": "2026-01-10T14:32:00Z",
      "severity": "WARNING",
      "message": "Deprecation: Old API method called",
      "component": "QuizTaker",
      "resolved": true
    }
  ],
  "alerts": [],
  "lastBackup": "2026-01-10T00:00:00Z",
  "nextBackup": "2026-01-11T00:00:00Z"
}
```

---

## ✅ TEST DATA VERIFICATION

```json
{
  "verification": {
    "studentsCreated": 3,
    "teachersCreated": 2,
    "parentCreated": 1,
    "coursesCreated": 2,
    "modulesCreated": 9,
    "practiceQuizzesCreated": 3,
    "publishedQuizzesCreated": 2,
    "quizAttemptsRecorded": 4,
    "tutorSessionsRecorded": 1,
    "totalQuizzesTaken": 8,
    "averageStudentScore": 80.25,
    "systemHealthy": true,
    "allDataConsistent": true
  },
  "status": "✅ VERIFIED - Ready for Testing"
}
```

---

## 📊 SUMMARY

**Test Database State:**

- ✅ 3 Students with different progress levels
- ✅ 2 Teachers with active courses
- ✅ 2 Courses with complete modules
- ✅ Multiple quizzes (practice and published)
- ✅ Quiz attempts with AI grading
- ✅ Analytics data populated
- ✅ Tutor interactions recorded
- ✅ System healthy and ready

**This represents a realistic snapshot of what the database contains after users have been actively using the platform for about a week.**

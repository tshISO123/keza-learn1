> **MANUAL TEST PLAN. No recorded results.** This describes manual checks to perform. It is not evidence that they were run or passed.

---

# E2E Testing Execution Checklist

**Date Started:** January 10, 2026
**Overall Status:** ⏳ IN PROGRESS

---

## PRE-TEST SETUP (Do this first!)

- [ ] **Stop current dev server** (if running)
- [ ] **Clear browser cache** (Ctrl+Shift+Del)
- [ ] **Open DevTools** (F12) → Network & Console tabs
- [ ] **Open frontend:** http://localhost:5174
- [ ] **Have this guide open** in another window
- [ ] **Create test user accounts:**

```
STUDENT ACCOUNTS:
- Email: student1@bkeza.test
  Password: Test123!@
  Name: Alice Johnson

- Email: student2@bkeza.test
  Password: Test123!@
  Name: Bob Smith

TEACHER ACCOUNTS:
- Email: teacher1@bkeza.test
  Password: Test123!@
  Name: Mrs. Thandi

- Email: teacher2@bkeza.test
  Password: Test123!@
  Name: Mr. Sipho

PARENT ACCOUNTS:
- Email: parent1@bkeza.test
  Password: Test123!@
  Child: Alice Johnson
```

---

## ✅ SECTION 1: STUDENT FLOWS (12 tests)

### 1.1: Student Login & Dashboard

- [ ] Login with student1@bkeza.test
- [ ] Dashboard loads <3 seconds
- [ ] Student name visible
- [ ] Course cards displayed
- [ ] Progress bars show
- [ ] Profile menu works
- [ ] No console errors (F12 → Console)

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.2: View Enrolled Courses

- [ ] Click course card
- [ ] Course details load
- [ ] Teacher name shown
- [ ] Modules listed
- [ ] Module count correct
- [ ] Progress accurate
- [ ] Tools dropdown works

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.3: View Modules in Course

- [ ] Click first module
- [ ] Module content loads
- [ ] Items displayed (video, quiz, notes)
- [ ] Item types correct
- [ ] Item count matches
- [ ] Can scroll through

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.4: Take Practice Quiz ⭐ CRITICAL

- [ ] Click "Tools" → "Practice Quiz"
- [ ] Modal appears with fields
- [ ] Topic field accepts input
- [ ] Difficulty selector works
- [ ] "Generate" button works
- [ ] Loading shown
- [ ] Questions appear <5 sec
- [ ] Questions render correctly
- [ ] Math (LaTeX) displays properly
- [ ] Options show correctly
- [ ] Can navigate between questions
- [ ] Submit works
- [ ] Results show
- [ ] Score displayed
- [ ] Can retake

**Result:** [ ] PASS [ ] FAIL ❌ CRITICAL IF FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.5: View Published Quizzes

- [ ] "Available Quizzes" section visible
- [ ] Quiz cards show title/topic/difficulty
- [ ] "Take Quiz" buttons visible
- [ ] Quiz count correct
- [ ] Quizzes are accurate

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.6: Take Published Quiz ⭐ CRITICAL

- [ ] Click "Take Quiz"
- [ ] Quiz modal opens
- [ ] Questions load
- [ ] Progress shown (Q 1 of 10)
- [ ] Previous/Next buttons work
- [ ] Cannot see answers before submit
- [ ] Submit button visible
- [ ] Submit works
- [ ] Results appear
- [ ] Score shown
- [ ] Feedback provided
- [ ] Results saved in history

**Result:** [ ] PASS [ ] FAIL ❌ CRITICAL IF FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.7: View Quiz Results History

- [ ] Results visible after submission
- [ ] Date/time recorded
- [ ] Score shown
- [ ] Can view previous attempts
- [ ] History organized by date

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.8: View Mastery Radar (if available)

- [ ] Mastery visualization appears
- [ ] Topics listed
- [ ] Progress indicators shown
- [ ] Updates after quiz

**Result:** [ ] PASS [ ] FAIL [ ] N/A
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.9: AI Tutor Session ⭐ IMPORTANT

- [ ] Find "Chat Tutor" or similar
- [ ] Chat opens
- [ ] Can type message
- [ ] AI responds
- [ ] Response relevant
- [ ] Math renders correctly
- [ ] Conversation continues

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.10: Edit Profile

- [ ] Profile editor opens
- [ ] Can edit fields
- [ ] Changes save
- [ ] Profile updates in dashboard

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.11: Avatar Shop (if available)

- [ ] Shop opens
- [ ] Options display
- [ ] Can select items
- [ ] Avatar updates

**Result:** [ ] PASS [ ] FAIL [ ] N/A
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 1.12: Enroll in Course

- [ ] Find "Available Courses"
- [ ] Click "Request Enrollment"
- [ ] Confirmation shown
- [ ] Course added

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

**STUDENT SECTION SUMMARY:** \_\_\_/12 PASS

---

## 🎓 SECTION 2: TEACHER FLOWS (10 tests)

### 2.1: Teacher Login & Dashboard

- [ ] Login with teacher1@bkeza.test
- [ ] Dashboard loads <3 seconds
- [ ] Teacher name displayed
- [ ] Course list shows
- [ ] Menus accessible
- [ ] Can switch views

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.2: Create Course

- [ ] Click "New Course" button
- [ ] Form appears
- [ ] Fill: Title, Grade, Subject
- [ ] Validation works
- [ ] Course created
- [ ] Appears in list

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.3: Add Module to Course

- [ ] Open course in builder
- [ ] Click "Add Module"
- [ ] Enter module title
- [ ] Save module
- [ ] Module appears in list

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.4: Add Content to Module

- [ ] Click "Add Item"
- [ ] Select item type (Video/Note/Quiz)
- [ ] Fill form fields
- [ ] Save item
- [ ] Item appears with correct icon

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.5: Generate Quiz ⭐ CRITICAL

- [ ] Click profile menu → "Generate Quizzes"
- [ ] Modal opens
- [ ] Course selector works
- [ ] Fill quiz form:
  - Topic: "Quadratic Equations"
  - Difficulty: "Medium"
  - Questions: 5
- [ ] Click "Generate"
- [ ] Loading shown
- [ ] Questions appear <10 sec
- [ ] Questions display correctly
- [ ] Marks calculated
- [ ] Quiz in DRAFT status

**Result:** [ ] PASS [ ] FAIL ❌ CRITICAL IF FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.6: Publish Quiz

- [ ] Select draft quiz
- [ ] Click "Publish"
- [ ] Status changes to PUBLISHED
- [ ] Students can see it

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.7: Edit Draft Quiz

- [ ] Select DRAFT quiz
- [ ] Click "Edit"
- [ ] Modify question
- [ ] Changes save
- [ ] Cannot edit after publish

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.8: Delete Quiz

- [ ] Select quiz
- [ ] Click "Delete"
- [ ] Confirm deletion
- [ ] Quiz removed

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.9: View Student Submissions

- [ ] Go to published quiz
- [ ] Look for "Submissions"
- [ ] View student results
- [ ] Shows name, score, date
- [ ] Can click for details

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 2.10: View Class Analytics

- [ ] Click "Analytics" tab
- [ ] Dashboard loads
- [ ] Shows class metrics
- [ ] Can filter by quiz/period
- [ ] Metrics accurate

**Result:** [ ] PASS [ ] FAIL [ ] N/A
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

**TEACHER SECTION SUMMARY:** \_\_\_/10 PASS

---

## 🔄 SECTION 3: INTERACTIONS (5 tests)

### 3.1: Student Requests Enrollment

- [ ] (Student) Find available course
- [ ] Click "Request Enrollment"
- [ ] (Teacher) Check requests
- [ ] Request appears

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 3.2: Teacher Approves Enrollment

- [ ] (Teacher) Approve request
- [ ] (Student) Refresh dashboard
- [ ] Course now in list
- [ ] Can access content

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 3.3: Teacher Posts Announcement

- [ ] (Teacher) Click "Post Announcement"
- [ ] Enter message
- [ ] Post it
- [ ] (Student) See announcement

**Result:** [ ] PASS [ ] FAIL [ ] N/A
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 3.4: Student Takes Quiz, Gets Feedback

- [ ] (Student) Submit quiz
- [ ] AI grades it
- [ ] Feedback shown
- [ ] Explanations provided
- [ ] Mastery level shown

**Result:** [ ] PASS [ ] FAIL
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

---

### 3.5: Teacher Exports Student Data

- [ ] (Teacher) Click "Export"
- [ ] Select data
- [ ] Download file
- [ ] Verify data correct

**Result:** [ ] PASS [ ] FAIL [ ] N/A
**Time:** **\_** min
**Notes:**

```
✅
❌
🔶
```

**INTERACTIONS SUMMARY:** \_\_\_/5 PASS

---

## 📊 SECTION 4: ANALYTICS (8 tests)

### 4.1-4.8: Analytics Features

- [ ] Quiz analytics: Yes [ ] No [ ] N/A
- [ ] Student trends: Yes [ ] No [ ] N/A
- [ ] Topic mastery: Yes [ ] No [ ] N/A
- [ ] Class report: Yes [ ] No [ ] N/A
- [ ] API usage shown: Yes [ ] No [ ] N/A
- [ ] Cache hits tracked: Yes [ ] No [ ] N/A
- [ ] Error logs: Yes [ ] No [ ] N/A
- [ ] System health: Yes [ ] No [ ] N/A

**ANALYTICS SUMMARY:** \_\_\_/8 (or N/A if features not implemented yet)

---

## 🤖 SECTION 5: TUTOR AI (4 tests)

### 5.1-5.4: AI Tutor Features

- [ ] Chat opens: Yes [ ] No
- [ ] Responds to questions: Yes [ ] No
- [ ] Maintains context: Yes [ ] No
- [ ] Can switch topics: Yes [ ] No

**TUTOR SUMMARY:** \_\_\_/4 PASS

---

## ⚡ SECTION 6: COST & PERFORMANCE (4 tests)

### 6.1: Cost Optimization

- [ ] Generate "Linear Equations" quiz (note cost)
- [ ] Generate same topic again (note cost)
- [ ] **Second should be 80% cheaper**
- [ ] Cost shown in analytics

**Result:** [ ] PASS [ ] FAIL
**First Cost:** $**\_\_\_**
**Second Cost:** $**\_\_\_**
**Savings:** **\_\_\_**%

---

### 6.2: Response Times

Open DevTools → Network tab. Check times:

- [ ] Dashboard loads: <2 seconds
- [ ] Quiz generation: <10 seconds
- [ ] Quiz submit: <2 seconds
- [ ] Results view: <1 second

**Result:** [ ] PASS [ ] FAIL

---

### 6.3: Memory Usage

DevTools → Memory tab:

- [ ] Initial memory: **\_\_\_** MB
- [ ] After 5 quizzes: **\_\_\_** MB
- [ ] Growth: **\_\_\_** MB (should be <100 MB)

**Result:** [ ] PASS [ ] FAIL

---

### 6.4: No Errors in Console

- [ ] Open DevTools → Console
- [ ] Perform all tests
- [ ] **Count errors:** **\_\_\_**
- [ ] Should be 0 errors

**Result:** [ ] PASS (0 errors) [ ] FAIL (**\_** errors)

---

## 📋 FINAL SUMMARY

**TOTAL TESTS:** 39
**TESTS PASSED:** **\_**/39
**TESTS FAILED:** **\_**/39
**TESTS SKIPPED:** **\_**/39
**PASS RATE:** **\_**%

### By Category:

- Student Flows: **\_**/12
- Teacher Flows: **\_**/10
- Interactions: **\_**/5
- Analytics: **\_**/8
- Tutor AI: **\_**/4
- Performance: **\_**/4

---

## 🚨 CRITICAL ISSUES FOUND

List any blocking issues:

1. [ ] None found! ✅

OR

1. ❌ **Issue:** **********\_\_\_\_**********
   **Severity:** [ ] Critical [ ] High [ ] Medium [ ] Low
   **Affects:** **********\_\_\_\_**********
2. ❌ **Issue:** **********\_\_\_\_**********
   **Severity:** [ ] Critical [ ] High [ ] Medium [ ] Low
   **Affects:** **********\_\_\_\_**********

---

## 🎯 LAUNCH READINESS

- [ ] All critical tests passing
- [ ] No data loss
- [ ] No cross-user data leak
- [ ] Performance acceptable
- [ ] Cost optimization working
- [ ] **READY TO LAUNCH! 🚀**

OR

- [ ] Issues need fixing before launch
      **Blockers:**
  1. ***
  2. ***
  3. ***

---

## 📝 NOTES & OBSERVATIONS

```
What surprised you?


What worked better than expected?


What needs improvement?


What should we prioritize post-launch?


Any bugs to report?

```

---

## ✅ COMPLETION

**Testing Started:** ******\_******
**Testing Completed:** ******\_******
**Total Time:** ****\_\_**** hours
**Tester Name:** ******\_******
**Signature:** ******\_******

---

**Next Step:** Save this checklist and start testing! Follow E2E_TESTING_GUIDE.md for detailed instructions on each test. 🚀

> **MANUAL TEST PLAN. No recorded results.** This describes manual checks to perform. It is not evidence that they were run or passed.

---

# End-to-End Testing Guide - Complete User Flows

**Start Date:** January 10, 2026
**Scope:** All features - Analytics, Teacher, Student, Student↔Teacher interactions
**Objective:** Verify everything works as intended
**Status:** Ready to execute

---

## 📋 Quick Navigation

| User Type             | Tests         | Time     |
| --------------------- | ------------- | -------- |
| **Student**           | 12 flows      | 45 min   |
| **Teacher**           | 10 flows      | 60 min   |
| **Student ↔ Teacher** | 5 flows       | 30 min   |
| **Analytics**         | 8 flows       | 30 min   |
| **Tutor AI**          | 4 flows       | 20 min   |
| **Total**             | 39 test flows | ~3 hours |

---

## 🧪 SECTION 1: STUDENT FLOWS

### Test 1.1: Student Login & Dashboard

**Expected:** Student logs in and sees personalized dashboard

```
STEPS:
1. Navigate to http://localhost:5174
2. Login as: student@test.com / password123
3. Wait for dashboard to load

VERIFY:
✅ Page loads in <3 seconds (no white screen)
✅ Student name visible in profile
✅ Course cards display with:
   - Course title
   - Teacher name
   - Number of modules
   - Progress bar (%)
✅ Profile menu accessible
✅ Theme toggle works (dark/light)

FAIL IF:
❌ White screen
❌ Course list empty
❌ Progress bar incorrect
❌ Slowness >5 seconds
```

### Test 1.2: View Enrolled Courses

**Expected:** Student can see all enrolled courses with details

```
STEPS:
1. From dashboard, click on a course card

VERIFY:
✅ Course details page loads
✅ Course title displayed
✅ Teacher name shown
✅ Grade level visible
✅ Module list shows all modules
✅ Each module shows: title, progress, item count
✅ "Resume Next" button works if in progress
✅ "Tools" dropdown accessible

FAIL IF:
❌ Modules not loading
❌ Progress calculation wrong
❌ Course info missing
```

### Test 1.3: View Modules in Course

**Expected:** Student can navigate modules and see content

```
STEPS:
1. Click on first module in course
2. View module details

VERIFY:
✅ Module content loads
✅ Module items display (videos, notes, quizzes, etc.)
✅ Item progress shown
✅ Item icons correct (video icon for videos, etc.)
✅ Item count matches
✅ Can scroll through items

FAIL IF:
❌ Items not loading
❌ Wrong item types shown
❌ Progress bar incorrect
```

### Test 1.4: Take Practice Quiz

**Expected:** Student generates and takes practice quiz

```
STEPS:
1. Click "Tools" dropdown in course view
2. Click "Practice Quiz" button
3. Modal opens with topic selection
4. Enter topic (e.g., "Quadratic Equations")
5. Select difficulty (Easy/Medium/Hard)
6. Click "Generate Quiz"
7. Wait for quiz to generate
8. Answer 3-5 questions
9. Submit quiz

VERIFY:
✅ Modal appears with form fields
✅ Form validation works (required fields)
✅ Loading state shown while generating
✅ Questions appear after generation (<5 sec)
✅ Questions display correctly (text, LaTeX math)
✅ Options render properly (MCQ or text input)
✅ Can navigate between questions
✅ Submit button works
✅ Results show score and feedback
✅ Mastery level displayed
✅ Can retake quiz

FAIL IF:
❌ Generation fails
❌ Questions don't appear
❌ Math rendering broken
❌ Submit doesn't work
❌ No feedback shown
```

### Test 1.5: View Published Quizzes

**Expected:** Student sees quizzes published by teacher

```
STEPS:
1. In course view, scroll to "Available Quizzes" section
2. Look for published quizzes

VERIFY:
✅ "Available Quizzes" section visible
✅ Quiz cards show:
   - Quiz title
   - Topic
   - Difficulty level
   - Total marks
✅ "Take Quiz" button visible on each
✅ Quiz count correct

FAIL IF:
❌ Section not visible
❌ No quizzes showing (if teacher published any)
❌ Information incomplete
```

### Test 1.6: Take Published Quiz (Teacher-Generated)

**Expected:** Student takes quiz published by teacher

```
STEPS:
1. Click "Take Quiz" on published quiz
2. Modal opens with quiz questions
3. Answer all questions
4. Submit quiz

VERIFY:
✅ Quiz modal appears
✅ Questions load correctly
✅ Progress indicator shows (Q 1 of 10, etc.)
✅ Can navigate between questions (Previous/Next)
✅ Submit button visible
✅ Cannot see answer key before submit
✅ Submit works
✅ Results displayed immediately
✅ Score shown
✅ Feedback provided
✅ Results saved (can view history)

FAIL IF:
❌ Questions not loading
❌ Answer keys visible before submit
❌ Submit fails
❌ No results shown
```

### Test 1.7: View Quiz Results History

**Expected:** Student can see all past quiz attempts

```
STEPS:
1. After taking quiz, look for results view
2. Take another quiz
3. Check if history available

VERIFY:
✅ Results display after submission
✅ Score shown
✅ Date/time of attempt recorded
✅ Can view previous attempts
✅ Results organized by date
✅ Each result shows full details

FAIL IF:
❌ Results not saved
❌ History not available
❌ Results incomplete
```

### Test 1.8: View Mastery Radar

**Expected:** Student sees progress visualization

```
STEPS:
1. In StudentDashboard, look for "Mastery Radar" section (if available)
2. Or check course progress indicators

VERIFY:
✅ Mastery visualization appears (if implemented)
✅ Topics shown with progress
✅ Color coding indicates level
✅ Updates after quiz completion

FAIL IF:
❌ Not functional
❌ Data not updating
```

### Test 1.9: AI Tutor Session

**Expected:** Student can start chat with Thandi AI tutor

```
STEPS:
1. Look for "Chat Tutor" or similar button in tools
2. Start conversation
3. Ask a question: "Explain quadratic equations"
4. Wait for response

VERIFY:
✅ Chat interface opens
✅ Can type message
✅ AI responds with explanation
✅ Response relevant to topic
✅ Formatting correct (no LaTeX errors)
✅ Can continue conversation
✅ Chat context maintained

FAIL IF:
❌ Chat doesn't open
❌ No response from AI
❌ Off-topic responses
❌ LaTeX rendering broken
```

### Test 1.10: Edit Student Profile

**Expected:** Student can update profile information

```
STEPS:
1. Click profile menu → "Edit Profile"
2. Change name or other editable info
3. Save changes

VERIFY:
✅ Profile editor opens
✅ Current info pre-filled
✅ Can edit fields
✅ Changes save
✅ Profile updates in dashboard

FAIL IF:
❌ Editor doesn't open
❌ Changes don't save
❌ Info not updated
```

### Test 1.11: Avatar Shop (if available)

**Expected:** Student can customize avatar

```
STEPS:
1. Look for avatar customization option
2. Browse avatars/customization
3. Select and apply changes

VERIFY:
✅ Shop opens
✅ Options display
✅ Can select items
✅ Avatar updates

FAIL IF:
❌ Not working
❌ Changes don't save
```

### Test 1.12: Enroll in New Course

**Expected:** Student can request enrollment in available courses

```
STEPS:
1. Look for "Available Courses" or course catalog
2. Find course not enrolled in
3. Click "Request Enrollment" or "Join"

VERIFY:
✅ Request goes through
✅ Confirmation message shown
✅ Course added to "Pending Enrollments" or similar
✅ Teacher sees request

FAIL IF:
❌ Request fails
❌ No confirmation
❌ Course not added
```

---

## 🎓 SECTION 2: TEACHER FLOWS

### Test 2.1: Teacher Login & Dashboard

**Expected:** Teacher logs in and sees management dashboard

```
STEPS:
1. Navigate to http://localhost:5174
2. Login as: teacher@test.com / password123
3. Wait for dashboard

VERIFY:
✅ Page loads in <3 seconds
✅ Teacher name displayed
✅ Course list shows all teacher's courses
✅ Student list accessible
✅ Menu items visible (Courses, Quizzes, Analytics, etc.)
✅ Can switch between views

FAIL IF:
❌ White screen
❌ Course list empty
❌ Slowness
```

### Test 2.2: Create Course

**Expected:** Teacher can create new course

```
STEPS:
1. Click "New Course" or similar button
2. Enter course details:
   - Title: "Algebra Basics"
   - Grade: 10
   - Subject: "Mathematics"
3. Save course

VERIFY:
✅ Form appears with all fields
✅ Validation works (required fields)
✅ Course created successfully
✅ New course appears in list
✅ Course is editable

FAIL IF:
❌ Form doesn't appear
❌ Save fails
❌ Course not created
```

### Test 2.3: Add Module to Course

**Expected:** Teacher can create course modules

```
STEPS:
1. Open course in builder
2. Click "Add Module"
3. Enter module title: "Linear Equations"
4. Add module description
5. Save module

VERIFY:
✅ Module form appears
✅ Can enter details
✅ Module created
✅ Appears in module list
✅ Can add multiple modules

FAIL IF:
❌ Add button doesn't work
❌ Form validation fails
❌ Module not created
```

### Test 2.4: Add Content to Module

**Expected:** Teacher can add various content types (video, notes, quiz, etc.)

```
STEPS:
1. Open module in builder
2. Click "Add Item"
3. Select item type (Video/Note/Quiz/File)
4. Add title and content
5. Save item

VERIFY:
✅ Item type selector works
✅ Each item type form appears correctly
✅ Can enter content/URLs
✅ Item saved successfully
✅ Item appears in module
✅ Item type icon shown correctly

FAIL IF:
❌ Item type selector broken
❌ Forms don't work
❌ Items not saving
```

### Test 2.5: Generate Teacher Quiz

**Expected:** Teacher can generate AI-powered quiz

```
STEPS:
1. In TeacherDashboard, click profile menu
2. Click "Generate Quizzes"
3. Select a course from dropdown
4. Fill quiz form:
   - Topic: "Quadratic Equations"
   - Difficulty: "Medium"
   - Number of Questions: 5
5. Click "Generate Quiz"
6. Wait for generation (should be <10 seconds)

VERIFY:
✅ Quiz manager modal opens
✅ Course selector works
✅ Form fields present and validated
✅ Loading state shown
✅ Quiz generates (questions appear)
✅ Questions display with:
   - Question text
   - Question type (MCQ/Open)
   - Answer options (if MCQ)
   - Marks per question
✅ Quiz shown in DRAFT status
✅ Total marks calculated correctly

FAIL IF:
❌ Modal doesn't open
❌ Generation fails
❌ Questions don't appear
❌ Validation fails
```

### Test 2.6: Publish Quiz

**Expected:** Teacher can publish quiz for students to see

```
STEPS:
1. From generated quiz in list
2. Click "Publish" button
3. Confirm publication

VERIFY:
✅ Quiz status changes to PUBLISHED
✅ Quiz appears with green badge
✅ Students can now see this quiz in course
✅ Can view published quiz list separately

FAIL IF:
❌ Publish fails
❌ Status doesn't update
❌ Students don't see it
```

### Test 2.7: Edit Quiz (Draft Only)

**Expected:** Teacher can modify draft quizzes

```
STEPS:
1. In quiz list, select a DRAFT quiz
2. Click "Edit"
3. Modify a question
4. Save changes

VERIFY:
✅ Edit form appears
✅ Questions editable
✅ Changes save
✅ Cannot edit after publishing (or at least can't publish again)

FAIL IF:
❌ Edit doesn't work
❌ Changes not saved
```

### Test 2.8: Delete Quiz

**Expected:** Teacher can delete quizzes (draft only)

```
STEPS:
1. Select a DRAFT quiz
2. Click "Delete"
3. Confirm deletion

VERIFY:
✅ Confirmation dialog appears
✅ Quiz deleted after confirmation
✅ Quiz removed from list
✅ Cannot delete published (or soft-delete shown)

FAIL IF:
❌ Delete doesn't work
❌ Quiz still in list
```

### Test 2.9: View Student Submissions

**Expected:** Teacher can see student quiz attempts and scores

```
STEPS:
1. Go to published quiz
2. Look for "Submissions" or "Results" section
3. View student results

VERIFY:
✅ Results list appears
✅ Shows:
   - Student name
   - Score
   - Date/time of attempt
   - Attempt number
✅ Can click to see details
✅ Feedback provided by AI shown

FAIL IF:
❌ Results not showing
❌ Information incomplete
```

### Test 2.10: View Class Analytics (if available)

**Expected:** Teacher can see analytics dashboard

```
STEPS:
1. In dashboard, look for Analytics/Reports tab
2. View class performance

VERIFY:
✅ Analytics page loads
✅ Shows class-wide metrics:
   - Average scores
   - Topic mastery levels
   - Student progress
   - Quiz completion rates
✅ Can filter by time period or quiz

FAIL IF:
❌ Analytics not available
❌ Data incomplete
```

---

## 🔄 SECTION 3: STUDENT ↔ TEACHER INTERACTIONS

### Test 3.1: Student Requests Enrollment

**Expected:** Student enrolls, teacher receives request

```
STEPS:
1. (Student) Find available course
2. (Student) Click "Request Enrollment"
3. (Teacher) Check "Enrollment Requests"

VERIFY:
✅ Student request creates notification
✅ Teacher sees pending enrollment
✅ Shows student name and date
✅ Can approve/reject

FAIL IF:
❌ Request doesn't go through
❌ Teacher doesn't see it
```

### Test 3.2: Teacher Approves Enrollment

**Expected:** Teacher approves and student gains access

```
STEPS:
1. (Teacher) Find pending enrollment request
2. (Teacher) Click "Approve"

VERIFY:
✅ Enrollment approved
✅ Student now sees course in their dashboard
✅ Student has access to content
✅ Enrollment status changes to "approved"

FAIL IF:
❌ Approval doesn't work
❌ Student can't access course
```

### Test 3.3: Teacher Posts Announcement

**Expected:** Teacher posts message, students see it

```
STEPS:
1. (Teacher) In course, click "Post Announcement"
2. Enter title and message
3. Post announcement
4. (Student) Refresh course view

VERIFY:
✅ Announcement posted
✅ Appears in course announcements
✅ Student can see it
✅ Shows teacher name and date
✅ Can view full announcement

FAIL IF:
❌ Announcement not posted
❌ Student doesn't see it
```

### Test 3.4: Teacher Grades Quiz, Student Sees Feedback

**Expected:** AI grades quiz, student gets detailed feedback

```
STEPS:
1. (Student) Submit quiz
2. System grades with AI
3. (Student) See results with feedback

VERIFY:
✅ AI grades immediately (or within a few seconds)
✅ Score shown
✅ For each question:
   - Student's answer
   - Correct answer (if MCQ)
   - Explanation provided by AI
✅ Mastery level shown
✅ Overall feedback provided

FAIL IF:
❌ Grading doesn't happen
❌ Feedback missing
❌ Explanations wrong
```

### Test 3.5: Teacher Exports Student Data

**Expected:** Teacher can download student performance data

```
STEPS:
1. (Teacher) Select class or specific quiz
2. Look for "Export" or "Download" option
3. Download student data

VERIFY:
✅ Export option works
✅ File downloads (CSV or similar)
✅ Data includes:
   - Student names
   - Scores
   - Dates
   - Quiz information
✅ Data correct

FAIL IF:
❌ Export doesn't work
❌ File doesn't download
❌ Data missing/incorrect
```

---

## 📊 SECTION 4: ANALYTICS FLOWS

### Test 4.1: View Quiz Analytics

**Expected:** Analytics show quiz performance data

```
STEPS:
1. In analytics dashboard/section
2. Select a quiz

VERIFY:
✅ Shows:
   - Total attempts
   - Average score
   - Pass rate (%)
   - Score distribution
   - Most difficult questions
   - Most missed topics

FAIL IF:
❌ Analytics not available
❌ Data incorrect
❌ Missing key metrics
```

### Test 4.2: View Student Performance Trends

**Expected:** See how student improves over time

```
STEPS:
1. Select a student
2. View performance over time

VERIFY:
✅ Shows quiz attempts chronologically
✅ Score progression visible
✅ Improvement/decline shown
✅ Topics covered tracked

FAIL IF:
❌ Trends not available
❌ Data not accurate
```

### Test 4.3: View Topic Mastery (if available)

**Expected:** See student's mastery levels by topic

```
STEPS:
1. Look for "Mastery Radar" or topic breakdown
2. View by topic

VERIFY:
✅ Topics listed
✅ Mastery level for each
✅ Visual representation clear
✅ Reflects quiz performance

FAIL IF:
❌ Mastery tracking not working
❌ Data incorrect
```

### Test 4.4: Export Class Report

**Expected:** Teacher can generate and download class report

```
STEPS:
1. In analytics
2. Click "Generate Report" or "Export"
3. Specify date range
4. Download

VERIFY:
✅ Report includes:
   - Class average
   - Individual scores
   - Attendance (if tracked)
   - Mastery by topic
✅ PDF or Excel format
✅ Professional appearance

FAIL IF:
❌ Report generation fails
❌ Data incomplete
```

### Test 4.5: View Gemini API Usage

**Expected:** Analytics show AI API usage and costs

```
STEPS:
1. Look for "Usage" or "Billing" section
2. View API calls and costs

VERIFY:
✅ Shows total API calls
✅ Cost calculation visible
✅ Cost per quiz generation shown
✅ Projected monthly cost
✅ Quota remaining shown

FAIL IF:
❌ Usage tracking not working
❌ Calculations wrong
```

### Test 4.6: Check Cost Optimization (Cache Hits)

**Expected:** Analytics show cache hit rate

```
STEPS:
1. Generate same quiz topic twice
2. Check analytics for cache data

VERIFY:
✅ First generation: No cache hit
✅ Second generation: Cache hit shown
✅ Cost savings calculated correctly (should be ~80% lower)
✅ Cache statistics available

FAIL IF:
❌ Cache not working
❌ Same cost both times
```

### Test 4.7: View Error Logs

**Expected:** Can see system errors and issues

```
STEPS:
1. Look for error/logging section (admin)
2. View recent errors

VERIFY:
✅ Error logs display
✅ Timestamp shown
✅ Error message clear
✅ Can filter by type/severity

FAIL IF:
❌ Logs not available
❌ Information incomplete
```

### Test 4.8: View System Health

**Expected:** System status and performance metrics

```
STEPS:
1. Look for system health dashboard
2. Check metrics

VERIFY:
✅ Shows:
   - Uptime
   - Response times
   - Database health
   - Cache status
   - API availability
✅ All green/normal

FAIL IF:
❌ Health dashboard missing
❌ Issues not reported
```

---

## 🤖 SECTION 5: TUTOR AI FLOWS

### Test 5.1: Start Tutor Session

**Expected:** Student can initiate AI tutor conversation

```
STEPS:
1. Click "Chat with Thandi" or similar
2. Select subject (if prompted)
3. Chat interface opens

VERIFY:
✅ Chat window appears
✅ Text input ready
✅ Subject context visible
✅ Can type message

FAIL IF:
❌ Chat doesn't open
❌ Cannot type
```

### Test 5.2: Ask Math Question

**Expected:** Tutor explains math concept with LaTeX

```
STEPS:
1. Ask: "What is the quadratic formula?"
2. Wait for response

VERIFY:
✅ Response arrives within 3 seconds
✅ Explanation clear
✅ LaTeX math rendered correctly (not broken)
✅ Answer relevant
✅ Professional tone

FAIL IF:
❌ No response
❌ LaTeX broken
❌ Wrong answer
```

### Test 5.3: Follow-up Questions

**Expected:** Tutor maintains context across messages

```
STEPS:
1. Ask initial question
2. Ask follow-up: "Can you show me an example?"
3. Ask another: "How do I solve this using this method?"

VERIFY:
✅ Tutor remembers context
✅ Examples relevant
✅ Builds on previous responses
✅ Conversation flows naturally

FAIL IF:
❌ Context lost
❌ Responses generic
```

### Test 5.4: Topic Change

**Expected:** Tutor can switch topics smoothly

```
STEPS:
1. Discuss one topic
2. Ask about different topic
3. Tutor switches context

VERIFY:
✅ New topic understood
✅ No confusion from previous topic
✅ Explains new topic correctly
✅ Can reference old topic if needed

FAIL IF:
❌ Tutor confused
❌ Wrong answers
```

---

## 🧮 SECTION 6: COST & PERFORMANCE VALIDATION

### Test 6.1: Quiz Generation Cost

**Expected:** First quiz costs more, cached subsequent quizzes cost less

```
STEPS:
1. Generate quiz: "Quadratic Equations" (first time)
   - Note generation time: T1
   - Note cost in analytics
2. Generate same topic again
   - Note generation time: T2
   - Note cost in analytics

VERIFY:
✅ T1 > T2 (second faster due to cache)
✅ First cost ≈ $0.003 (200 tokens @ $0.015/1k)
✅ Second cost ≈ $0.0006 (40 tokens @ $0.015/1k) or $0 (cache hit)
✅ Savings visible in analytics

FAIL IF:
❌ Second takes same time
❌ Cost same both times
❌ No cache working
```

### Test 6.2: API Response Time

**Expected:** APIs respond quickly

```
STEPS:
1. Use browser DevTools (F12 → Network tab)
2. Perform various actions:
   - Load dashboard (<2s)
   - Generate quiz (<10s)
   - Submit quiz (<2s)
   - View results (<1s)

VERIFY:
✅ Dashboard: <2s
✅ Quiz generation: <10s
✅ Quiz submission: <2s
✅ Results view: <1s
✅ All <500ms average

FAIL IF:
❌ Any action >15s
❌ Consistent slowness
```

### Test 6.3: Memory Usage

**Expected:** App doesn't leak memory

```
STEPS:
1. Open DevTools → Performance tab
2. Take initial memory snapshot
3. Generate 5 quizzes in succession
4. Submit 5 quizzes in succession
5. Take final memory snapshot
6. Compare

VERIFY:
✅ Memory increase <100MB
✅ Garbage collection working
✅ No memory spike with repeated actions

FAIL IF:
❌ Memory growth >300MB
❌ Not releasing memory
```

### Test 6.4: Concurrent Users Handling

**Expected:** System handles multiple users simultaneously

```
STEPS:
1. (If possible) Have multiple people test simultaneously
2. Or simulate with multiple tabs/browser instances
3. All performing actions at same time

VERIFY:
✅ All requests succeed
✅ No "server busy" errors
✅ Response times don't degrade significantly
✅ Data doesn't cross between users

FAIL IF:
❌ Requests fail under load
❌ Cross-user data visible
❌ Significant slowdown
```

---

## 🛠️ TEST EXECUTION FORMAT

For each test, document:

```
TEST: [Name]
STATUS: [ ] PASS  [ ] FAIL  [ ] PARTIAL
TIME: _____ min
NOTES:
- ✅ What worked
- ❌ What failed
- 🔶 Issues found
- 💡 Suggestions

EXPECTED RESULT:
[What should happen]

ACTUAL RESULT:
[What actually happened]

ISSUE (if failed):
[Describe the problem]

REPRODUCTION STEPS:
[How to reproduce the issue]
```

---

## 🎯 SUCCESS CRITERIA

**ALL TESTS PASSING:**

- ✅ 100% feature coverage
- ✅ No critical bugs
- ✅ Performance acceptable
- ✅ Cost optimization working
- ✅ Ready to launch 🚀

**LAUNCH BLOCKING ISSUES:**

- ❌ White screen on login
- ❌ Quiz generation fails
- ❌ Quiz submission fails
- ❌ Results not showing
- ❌ Cost spiraling (cache not working)
- ❌ Data loss / cross-user data leak

**NICE TO HAVE (Post-Launch):**

- Analytics missing data
- Minor UI issues
- Performance improvements

---

## 📝 REPORT TEMPLATE

Create a TEST_E2E_RESULTS.md file with:

```markdown
# End-to-End Test Results

Date: January 10, 2026
Tester: [Your Name]
Duration: X hours

## Summary

- Tests Passed: XX/39
- Tests Failed: X/39
- Pass Rate: XX%

## Critical Issues

[List any blocking issues]

## By Section

- Student Flows: X/12 ✅
- Teacher Flows: X/10 ✅
- Interactions: X/5 ✅
- Analytics: X/8 ✅
- Tutor AI: X/4 ✅
- Cost & Performance: X/4 ✅

## Detailed Results

[Include all test results]

## Recommendations

[What needs fixing before launch]
```

---

## 🚀 Ready to Test?

**Everything is ready:**

1. Frontend running on port 5174
2. All components integrated
3. Features implemented
4. Tests documented

**NEXT STEPS:**

1. Start with Section 1 (Student Flows) - 45 min
2. Move to Section 2 (Teacher Flows) - 60 min
3. Test interactions - 30 min
4. Check analytics - 30 min
5. Validate performance - 20 min
6. Document results - 15 min

**Total Time:** ~3 hours for complete E2E testing

**Expected Result:** Find any remaining issues before public launch 🎯

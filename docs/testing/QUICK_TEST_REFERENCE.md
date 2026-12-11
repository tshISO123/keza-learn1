> **MANUAL TEST PLAN. No recorded results.** This describes manual checks to perform. It is not evidence that they were run or passed.

---

# Quick Test Reference Card

## 🎯 Test Accounts

```
STUDENT LOGIN:
├─ Email: student1@bkeza.test
├─ Password: Test123!@
└─ For practice quizzes, enrolled courses, results

TEACHER LOGIN:
├─ Email: teacher1@bkeza.test
├─ Password: Test123!@
└─ For quiz generation, course management, analytics

PARENT LOGIN:
├─ Email: parent1@bkeza.test
├─ Password: Test123!@
└─ For child monitoring dashboard
```

---

## ⚡ Fastest Tests (Do These First)

| Test          | Time       | Criticality |
| ------------- | ---------- | ----------- |
| Student Login | 1 min      | ⭐⭐⭐      |
| Practice Quiz | 5 min      | ⭐⭐⭐      |
| Teacher Login | 1 min      | ⭐⭐⭐      |
| Generate Quiz | 2 min      | ⭐⭐⭐      |
| View Results  | 1 min      | ⭐⭐        |
| **Total**     | **10 min** | **MVP**     |

---

## 🔍 What to Look For

### ✅ Green Lights (Everything Good)

- Page loads <3 seconds
- No white screen
- No console errors (F12)
- Data displays correctly
- Buttons work on click
- Forms validate input
- Results show after actions
- No slowness

### ❌ Red Lights (Problems!)

- White screen or blank page
- Loading spinner >10 seconds
- Console errors (red text in F12)
- Missing data
- Buttons don't respond
- Forms accept invalid input
- No results after action
- Significant slowness

---

## 🎮 Quick Test Flows

### Flow 1: Student Takes Practice Quiz (5 min)

```
1. Login as student1@bkeza.test
2. Go to any course
3. Click "Tools" → "Practice Quiz"
4. Topic: "Quadratic Equations"
5. Difficulty: "Medium"
6. Generate & Submit
7. ✅ See results
```

### Flow 2: Teacher Generates Quiz (5 min)

```
1. Login as teacher1@bkeza.test
2. Click profile → "Generate Quizzes"
3. Topic: "Linear Equations"
4. Questions: 5, Difficulty: Medium
5. Click "Generate"
6. ✅ See questions appear
```

### Flow 3: Cost Verification (10 min)

```
1. Generate "Algebra" quiz (Cost = $X)
2. Generate "Algebra" quiz again (Cost = $X * 0.2)
3. ✅ Cache saved 80% cost
```

---

## 🛠️ DevTools Shortcuts

**F12** - Open DevTools

- **Console tab** - Look for red errors
- **Network tab** - Check response times (<2s normal)
- **Memory tab** - Check for memory leaks

**Ctrl+Shift+Del** - Clear cache before testing

---

## 🎯 Critical Must-Pass Tests

These will BLOCK launch if they fail:

1. ⭐ **Student Login** → Dashboard loads
2. ⭐ **Practice Quiz** → Generates & submits
3. ⭐ **Teacher Quiz Gen** → Questions appear
4. ⭐ **Submit Quiz** → Results show
5. ⭐ **No White Screens** → App stable
6. ⭐ **No Console Errors** → Clean dev
7. ⭐ **Cost Works** → Cache saves 80%

**IF ANY OF THESE FAIL = CANNOT LAUNCH**

---

## 📊 Success Metrics

| Metric               | Target        | Status |
| -------------------- | ------------- | ------ |
| Tests Passing        | 90%+          | [ ]    |
| Avg Response         | <2s           | [ ]    |
| Quiz Gen             | <10s          | [ ]    |
| No Memory Leaks      | <100MB growth | [ ]    |
| Cache Hit Rate       | >50%          | [ ]    |
| Console Errors       | 0             | [ ]    |
| **Ready to Launch?** | **Yes ✅**    | [ ]    |

---

## 🚀 Go/No-Go Decision

**GO ✅** if:

- ✅ 35+/39 tests passing (90%+)
- ✅ No critical issues
- ✅ Quiz system works
- ✅ Results display
- ✅ <10 console errors
- ✅ Performance acceptable

**NO-GO ❌** if:

- ❌ White screen on login
- ❌ Quiz generation fails
- ❌ Results don't show
- ❌ Cost not optimized
- ❌ >5 critical errors
- ❌ Consistent slowness

---

## 📝 Quick Issue Log

```
Issue Found:
- Test: ___________________
- What: ___________________
- Severity: Critical / High / Medium / Low
- Reproduce: ___________________
- Screenshots: [capture if possible]
```

---

## 🎓 What Success Looks Like

**AFTER 3 HOURS OF TESTING:**

```
✅ Student can:
   └─ Login
   └─ Take practice quiz
   └─ Submit and see results
   └─ Chat with AI tutor

✅ Teacher can:
   └─ Login
   └─ Generate quiz
   └─ Publish it
   └─ See student results

✅ Analytics:
   └─ Track user actions
   └─ Calculate costs
   └─ Show performance

✅ System:
   └─ Responds quickly
   └─ No errors
   └─ Saves data correctly
   └─ READY TO LAUNCH! 🚀
```

---

## 🔄 Test Rotation

**If testing with others:**

| Person      | Task              | Time   |
| ----------- | ----------------- | ------ |
| You         | Student flows     | 1 hr   |
| Colleague 1 | Teacher flows     | 1 hr   |
| Colleague 2 | Analytics         | 30 min |
| You         | Aggregate results | 30 min |

**Run tests in PARALLEL for speed!**

---

## ⏱️ Timeline

```
00:00 - Setup & Login (5 min)
00:05 - Student Flows (45 min)
00:50 - Teacher Flows (60 min)
01:50 - Interactions (30 min)
02:20 - Analytics (30 min)
02:50 - Issues Review (10 min)
03:00 - COMPLETE ✅
```

---

## 📞 If Something Fails

1. **Screenshot** the error
2. **Note the time** it happened
3. **Record the exact error** message
4. **Try once more** to reproduce
5. **Check console** (F12) for tech details
6. **Document in checklist**
7. **Note severity** (critical/high/medium/low)

---

## 🎉 When You're Done

- [ ] Save E2E_TESTING_CHECKLIST.md with all results
- [ ] Note any issues in TEST_RESULTS.md
- [ ] Take screenshots of major flows (optional but helpful)
- [ ] Celebrate! Testing complete! 🎉
- [ ] Share results with team
- [ ] Decision: **Ready to Launch?** ✅ or ❌

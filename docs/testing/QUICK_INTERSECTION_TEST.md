> **MANUAL TEST PLAN. No recorded results.** This describes manual checks to perform. It is not evidence that they were run or passed.

---

# Quick Test Guide - Graph Intersections Feature

## 🚀 How to Test

### Step 1: Open the App

- Navigate to http://localhost:5175/ (dev server should be running on 5175, 5174, or 5173)
- Click on "Graphing Lab" or similar graphing feature

### Step 2: Plot Your First Graph

Enter a formula and click "Add" or "Plot":

```
x^2
```

✅ You should see a parabola curve

### Step 3: Plot a Second Graph

```
2*x + 1
```

✅ You should see a line curve

### Step 4: Look for Intersections

- **Gold circles** appear where the parabola meets the line
- **Gold label boxes** show exact coordinates like "(1.00, 3.00)"

---

## 📊 Test Cases

### Test 1: Linear Intersection (Easy)

```
Function 1: x^2 - 4
Function 2: x + 1
Expected:   2 intersection points in gold
```

### Test 2: Trigonometric Intersection (Multiple)

```
Function 1: sin(x)
Function 2: cos(x)
Expected:   Multiple gold intersection points (periodic)
Location:   Around x = π/4, 5π/4, etc.
```

### Test 3: No Intersection (Parallel)

```
Function 1: x^2
Function 2: x^2 + 1
Expected:   No gold circles (parallel curves, never meet)
```

### Test 4: Single Intersection

```
Function 1: e^x
Function 2: x + 2
Expected:   1 gold intersection point
Location:   Around x ≈ 1.15
```

### Test 5: Exponential vs Rational

```
Function 1: 2^x
Function 2: 1/x
Expected:   1-2 intersection points in gold
```

---

## 🎨 Visual Indicators

### What You'll See

**Individual Critical Points** (for each function):

- Colored circles (match function color)
- Darker labels
- Show: x-intercepts, y-intercepts, turning points

**Graph Intersections** (where 2+ graphs meet):

- **✨ GOLD large circles** (8px radius)
- **✨ Gold label backgrounds**
- **✨ Larger, more prominent styling**
- Shows exact coordinates: `(x.xx, y.yy)`

---

## 🐛 Troubleshooting

| Issue                       | Cause                                  | Solution                |
| --------------------------- | -------------------------------------- | ----------------------- |
| No gold circles appear      | Only 1 graph plotted                   | Add a second function   |
| Gold circles wrong position | Numerical algorithm fine-tuning needed | Zoom in to verify       |
| Missing intersection        | Very close/tangent curves              | Try different functions |
| Too many labels overlap     | Dense intersection points              | Zoom in for clarity     |

---

## ⚡ Performance Notes

- Intersection detection is **automatic** when you add 2+ graphs
- No button needed - it's computed during canvas render
- Can handle up to 6-8 functions before noticeable slowdown
- Bounds adjustment updates intersection points instantly

---

## 📚 Feature Comparison

| Type             | Color          | Size           | Label Style  | Purpose                    |
| ---------------- | -------------- | -------------- | ------------ | -------------------------- |
| X-Intercept      | Function color | Small(5px)     | Dark box     | Where curve crosses x-axis |
| Y-Intercept      | Function color | Small(5px)     | Dark box     | Where curve crosses y-axis |
| Turning Point    | Function color | Small(5px)     | Dark box     | Local max/min              |
| **Intersection** | **Gold**       | **Large(8px)** | **Gold box** | **Where 2+ curves meet**   |

---

## 💡 Educational Use Cases

1. **Solving Equations Graphically**
   - Plot f(x) and g(x)
   - Gold points show where f(x) = g(x)

2. **Understanding Function Behavior**
   - Compare function growth rates
   - See where one dominates another

3. **System of Equations**
   - Find solution points visually
   - Great for student intuition building

4. **Breakeven Analysis**
   - Cost vs. Revenue curves
   - Intersection = breakeven point

---

**The feature is now live! Try it out!** 🎉

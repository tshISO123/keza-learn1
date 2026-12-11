> **MANUAL TEST PLAN. No recorded results.** This describes manual checks to perform. It is not evidence that they were run or passed.

---

# Graphing Lab - Quick Testing Guide

## Quick Test: Copy & Paste These Functions

### 1. POLYNOMIAL FUNCTIONS

```
x^2              // Parabola
x^3              // Cubic
x^4 - 5*x^2 + 4  // Complex polynomial
-x^2             // Inverted parabola
2*x + 3          // Linear
```

### 2. TRIGONOMETRIC FUNCTIONS

```
sin(x)           // Sine wave
cos(x)           // Cosine wave
tan(x)           // Tangent with asymptotes
sec(x)           // Secant (1/cos)
csc(x)           // Cosecant (1/sin)
sin(x) + cos(x)  // Sum of waves
2*sin(x)         // Sine with amplitude 2
sin(2*x)         // Double frequency
```

### 3. INVERSE TRIGONOMETRIC FUNCTIONS

```
asin(x)          // Arc sine - domain [-1,1]
acos(x)          // Arc cosine - domain [-1,1]
atan(x)          // Arc tangent - all x
asin(x/2)        // Scaled arc sine
```

### 4. LOGARITHMIC FUNCTIONS

```
log(x)           // Base 10 logarithm
ln(x)            // Natural logarithm (base e)
log2(x)          // Binary logarithm (base 2)
2*ln(x)          // Scaled natural log
ln(x^2)          // Composition with power
```

### 5. EXPONENTIAL FUNCTIONS

```
e^x              // Natural exponential
2^x              // Binary exponential
3^x              // Base 3 exponential
e^(-x)           // Exponential decay
0.5^x            // Half-life decay
10^x             // Rapid growth
```

### 6. RATIONAL FUNCTIONS

```
1/x              // Reciprocal with asymptote
1/(x-1)          // Shifted reciprocal
(x^2+1)/(x-2)    // Complex rational
x/(x^2-1)        // Rational with multiple asymptotes
```

### 7. ROOT FUNCTIONS

```
sqrt(x)          // Square root - domain x≥0
cbrt(x)          // Cube root - all x
sqrt(x) + 1      // Shifted square root
x^(1/3)          // Alternative cube root
```

### 8. ABSOLUTE VALUE

```
abs(x)           // V-shaped function
abs(sin(x))      // Absolute sine waves
abs(x - 2)       // V-shape shifted
```

### 9. COMBINATIONS & COMPLEX

```
e^(-x) * sin(x)  // Damped oscillation ⭐ COOL!
sin(x) * cos(x)  // Trigonometric product
sqrt(x) * sin(x) // Root times wave
ln(x^2)          // Log composition
x^2 * sin(x)     // Polynomial times trig
1/(1+e^(-x))     // Sigmoid function ⭐ COOL!
```

---

## Expected System Behavior

### For Trigonometric Functions

When you plot `sin(x)` or `tan(x)`:

- ✅ X-axis automatically scales to: -2.2π to +2.2π
- ✅ Y-axis automatically scales to: -3.5 to +3.5
- ✅ Grid lines appear at π/2 intervals (shows periods)
- ✅ Takes a few seconds to calculate (worker processing)

### For Logarithmic Functions

When you plot `log(x)` or `ln(x)`:

- ✅ X-axis starts at 0.01 (positive domain only)
- ✅ Vertical asymptote visible at x=0
- ✅ Y-axis set to: -3 to +3
- ✅ Grid uses sensible intervals

### For Inverse Trig Functions

When you plot `asin(x)`:

- ✅ X-axis restricted to: -1.5 to +1.5 (domain is [-1,1])
- ✅ Y-axis set to: -2 to +2
- ✅ Very fine grid (0.25 interval) for precision
- ✅ Curve visible only in [-1,1] range

### For Exponential Functions

When you plot `e^x`:

- ✅ X-axis set to: -3 to +3
- ✅ Y-axis grows to: -1 to +20
- ✅ Shows rapid growth for x>0
- ✅ Approaches 0 as x→-∞

---

## Test Steps

### Step 1: Basic Test

1. Open the app and navigate to **Graphing Lab**
2. You should see `sin(x)` plotted by default
3. Check that the graph shows a proper wave

### Step 2: Test Math Helpers

1. Clear the input: Delete `sin(x)`
2. Click math helper button **"e"**
3. Type `^x` → Result should be `e^x`
4. Click **Plot**
5. Verify bounds auto-adjust for exponential

### Step 3: Test Logarithmic

1. Clear and type: `log(x)`
2. Plot it
3. Verify x-axis starts near 0 (positive domain)
4. Chat: "What happens at x=0?" → Thandi should explain asymptote

### Step 4: Test Inverse Trig

1. Click quick example: **`asin(x)`**
2. Verify x-axis bounds show [-1.5, 1.5]
3. Notice the curve is only visible in [-1, 1]

### Step 5: Test Complex Function

1. Type: `e^(-x) * sin(x)`
2. Plot
3. Should see a damped wave (sine wrapped in exponential decay)

### Step 6: Test AI Chat

1. Plot `sin(x)` using button
2. In chat, ask: "What's the period of this wave?"
3. Verify Thandi responds with "2π" or similar
4. Ask: "Plot the cosine"
5. Verify Thandi calls updateCanvas and plots `cos(x)`

### Step 7: Test Multiple Functions

1. Plot `sin(x)`
2. Chat: "Compare with cos(x)"
3. Verify system plots both on same graph in different colors

---

## Success Criteria

### Visual

- ✅ Graph displays smoothly without artifacts
- ✅ Bounds automatically adjust based on function type
- ✅ Grid lines appear at sensible intervals
- ✅ No overlapping UI elements

### Functional

- ✅ All 12 quick example buttons work
- ✅ Math helper buttons insert correct syntax
- ✅ Trigonometric functions scale to [-2.2π, 2.2π]
- ✅ Logarithmic functions start at positive x
- ✅ Inverse trig functions restrict to [-1, 1] domain
- ✅ Exponential functions scale y-axis appropriately
- ✅ Complex functions plot correctly

### AI Tutor

- ✅ Thandi understands function requests
- ✅ Thandi explains graph features
- ✅ Thandi plots multiple functions on request
- ✅ Thandi correctly names functions

### Performance

- ✅ Plotting takes <2 seconds
- ✅ No browser freeze or lag
- ✅ Smooth animation when graphs appear
- ✅ Works on mobile (lite mode responsive)

---

## Troubleshooting

| Issue                                 | Solution                                         |
| ------------------------------------- | ------------------------------------------------ |
| Graph doesn't appear                  | Wait 2 seconds, check browser console for errors |
| Math helper buttons don't insert text | Click on input field first, then click helper    |
| LaTeX preview shows wrong format      | Refresh page or clear cache                      |
| Bounds don't adjust for trig          | Clear input, try `sin(x)` from quick examples    |
| Thandi doesn't respond                | Check that browser console shows no errors       |
| Graph appears cut off                 | Try a simpler function to verify bounds          |

---

## Browser DevTools Check

Open **Browser DevTools (F12)** → **Console** tab:

### Expected Logs

```
[GraphingEngine] Booting scientific core: graphing-lab-user-123
[ScientificSlate] Worker initialized
[Draw] Canvas rendered at 1200x600
[UpdateCanvas] Formula: sin(x) validated
```

### Should NOT See

```
❌ Uncaught SyntaxError
❌ undefined variable
❌ Worker failed
```

---

## Final Verification

After testing all functions:

- [ ] Can plot at least one function from each of 9 categories
- [ ] Bounds auto-adjust for trig, log, inverse trig, exponential
- [ ] Math helpers insert functions correctly
- [ ] LaTeX preview displays functions
- [ ] AI Tutor responds to requests
- [ ] Multiple functions can plot together
- [ ] Example buttons work
- [ ] No JavaScript errors in console

**If all checked:** ✅ **READY FOR LAUNCH**

---

## Tips for Best Experience

1. **Use Quick Examples First** - Click pre-built examples to see system behavior
2. **Test One Category at a Time** - Test trig, then log, then inverse trig
3. **Watch the Bounds** - Notice how x/y scales change based on function
4. **Chat with Thandi** - Ask questions to see AI responses
5. **Compare Functions** - Plot multiple related functions to understand differences

---

## Notes for Developers

- Function parsing happens in `geometry.ts` (formula evaluation)
- Bounds detection in `ScientificSlate.tsx` (automatic scaling)
- Worker thread handles expensive calculations
- LaTeX rendering uses KaTeX library
- System instruction in `registry/subjects/graphing.ts`

**All ready for production testing! 🚀**

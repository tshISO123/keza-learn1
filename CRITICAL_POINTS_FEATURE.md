# Critical Points Detection Feature

## Overview

The graphing lab now automatically detects and displays **critical points** on all plotted functions:

- **X-Intercepts**: Points where the curve crosses the x-axis (y = 0)
- **Y-Intercept**: Point where the curve crosses the y-axis (x = 0)
- **Turning Points**: Local maxima and minima (extrema)
- **Graph Intersections** ✨ NEW: Points where two or more graphs meet (cross each other)

## How It Works

### 1. **Critical Points Detection** (`core/math/criticalPoints.ts`)

Five core detection algorithms:

#### `findXIntercepts(formula, bounds)`

- Scans the function across the domain
- Uses numerical root finding (Newton-like approach)
- Detects sign changes in the function values
- Refines with binary search for accuracy

#### `findYIntercept(formula)`

- Evaluates the function at x = 0
- Returns the point if defined

#### `findTurningPoints(formula, bounds)`

- Uses numerical derivative approximation
- Detects where the derivative changes sign
- Identifies local maxima and minima
- Filters out false positives with tolerance

#### `findIntersections(formula1, formula2, bounds)` ✨ NEW

- Finds where two curves intersect (where they meet)
- Uses sign-change detection on the difference between functions
- Refines intersection points with binary search for high accuracy
- Automatically called for every pair of plotted functions

#### `findAllCriticalPoints(formula, bounds)`

- Combines all detection methods
- Returns formatted list with coordinates and labels
- Filters points within visible bounds

### 2. **Canvas Rendering** (ScientificSlate.tsx)

**Visual Design for Individual Critical Points:**

- Colored circles matching the function color
- White (or dark) border for contrast
- Coordinate labels positioned above/below points with background boxes
- Labels show:
  - X-intercepts: `(x, 0)`
  - Y-intercept: `(0, y)`
  - Turning points: `Max/Min(x, y)` or `Turning(x, y)`

**Rendering Pipeline:**

1. Plot the function curves (existing code)
2. Extract critical points for each formula
3. Draw circles at critical point locations
4. Render coordinate labels with smart positioning
5. Labels auto-adjust to avoid canvas edges

### 3. **Performance Optimizations**

- Caching of critical point calculations (**TODO**: can be added to useMemo)
- Numerical algorithms tuned for speed:
  - 500-sample step for intercepts
  - 10 binary search iterations for refinement
  - 1000-sample derivative approximation
- Bounds checking to avoid rendering off-screen points

## Features Demonstrated

### Example: `f(x) = x² - 4`

- **X-Intercepts**: (-2, 0) and (2, 0)
- **Y-Intercept**: (0, -4)
- **Turning Point**: (0, -4) [Minimum]

### Example: `f(x) = sin(x)` on [-2π, 2π]

- **X-Intercepts**: At every multiple of π
- **Y-Intercept**: (0, 0)
- **Turning Points**: Maxima at π/2, 5π/2, ... and Minima at -π/2, 3π/2, ...

### Example: `f(x) = 1/x`

- **X-Intercepts**: None (never crosses x-axis)
- **Y-Intercept**: Undefined (discontinuous at x=0)
- **Turning Points**: None (monotonic on each side)

## Testing the Feature

1. Open the Graphing Lab
2. Plot a function (e.g., `x^2 - 4`)
3. Observe colored circles and labels at critical points
4. Zoom in/out to verify points move correctly with bounds
5. Try different functions to see varied critical point patterns

## Future Enhancements

- [ ] Cache critical points to avoid recalculation on every render
- [ ] Add tooltip on hover showing exact coordinates
- [ ] Toggle critical points visibility with a checkbox
- [ ] Highlight critical points for specific function type
- [ ] Add asymptotes detection for rational functions
- [ ] Intersection detection between multiple plotted curves
- [ ] Export critical points as a list for student reference
- [ ] Custom critical point threshold for turning point sensitivity

## File Changes

**Created:**

- `core/math/criticalPoints.ts` - All detection algorithms

**Modified:**

- `components/tutor/board/ScientificSlate.tsx` - Import and rendering of critical points

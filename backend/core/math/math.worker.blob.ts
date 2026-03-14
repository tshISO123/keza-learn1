
/**
 * Raw Worker Code as a string.
 * This bypasses Vite/Webpack worker loaders to ensure stability in all environments.
 */
export const MATH_WORKER_CODE = `
/* eslint-disable no-restricted-globals */

self.onmessage = (e) => {
    const { requestId, width, bounds, formulas } = e.data;
    const results = {};
    const features = {};

    const rangeX = bounds.maxX - bounds.minX;
    const stepX = rangeX / width;

    formulas.forEach(formula => {
        // Pre-compile the function
        const fn = compileFunction(formula);
        const yValues = new Float32Array(width + 1);
        
        // Feature containers
        const formulaFeatures = {
            roots: [],
            extrema: [],
            yIntercept: null
        };

        let prevY = NaN;
        let prevSlope = NaN; // 1 = up, -1 = down

        // 1. Calculate Curve
        for (let i = 0; i <= width; i++) {
            const x = bounds.minX + (i * stepX);
            const y = fn(x);
            yValues[i] = y;
        }
        
        // 2. Scan for Features (Post-calculation pass for cleaner logic)
        for (let i = 0; i <= width; i++) {
            const x = bounds.minX + (i * stepX);
            const y = yValues[i];

            if (isNaN(y)) continue;

            // Y-Intercept
            // Check if we crossed 0 on X axis or are effectively at 0
            if (Math.abs(x) < stepX / 2) {
                formulaFeatures.yIntercept = { x: 0, y: y };
            }

            if (i > 0) {
                const prevX = bounds.minX + ((i - 1) * stepX);
                const prevY = yValues[i-1];

                if (!isNaN(prevY)) {
                    // Root Detection (Sign Change)
                    // We check if Y crosses 0.
                    // Filter out asymptote jumps (huge delta)
                    if (Math.sign(prevY) !== Math.sign(y) && Math.sign(prevY) !== 0 && Math.sign(y) !== 0) {
                        const deltaY = Math.abs(y - prevY);
                        const canvasHeightEstimate = Math.abs(bounds.maxY - bounds.minY);
                        
                        // Heuristic: If jump is too big relative to X step, it might be an asymptote 1/x
                        // Only count if it looks continuous-ish
                        if (deltaY < canvasHeightEstimate) {
                            // Linear Interpolation for precise root X
                            const fraction = Math.abs(prevY) / (Math.abs(prevY) + Math.abs(y));
                            const rootX = prevX + (fraction * stepX);
                            formulaFeatures.roots.push({ x: rootX, y: 0 });
                        }
                    }

                    // Extrema Detection (Slope Change)
                    // Simple peak detection: prev < curr > next
                    if (i < width) {
                        const nextY = yValues[i+1];
                        if (!isNaN(nextY)) {
                            const isPeak = prevY < y && nextY < y;
                            const isValley = prevY > y && nextY > y;
                            
                            if (isPeak || isValley) {
                                // Basic debounce: don't add if very close to last one (noise)
                                const lastExt = formulaFeatures.extrema[formulaFeatures.extrema.length - 1];
                                if (!lastExt || Math.abs(x - lastExt.x) > (rangeX * 0.05)) {
                                     formulaFeatures.extrema.push({ x, y });
                                }
                            }
                        }
                    }
                }
            }
        }
        
        // Specific check for exact Y-intercept if not found in loop (e.g. if x=0 was skipped by float steps)
        if (!formulaFeatures.yIntercept && bounds.minX <= 0 && bounds.maxX >= 0) {
             const yInt = fn(0);
             if (!isNaN(yInt)) formulaFeatures.yIntercept = { x: 0, y: yInt };
        }

        results[formula] = yValues;
        features[formula] = formulaFeatures;
    });

    // Post results back
    self.postMessage({ requestId, results, features });
};

/**
 * Robust Math Parsing Logic
 */
function compileFunction(formula) {
    try {
        if (!formula) return () => NaN;
        
        let expr = formula.toLowerCase()
            .replace(/y\s*=\s*/g, '')
            .replace(/f\\(x\\)\s*=\s*/g, '')
            .trim();
            
        // Common substitutions
        expr = expr.replace(/\\^/g, '**');
        
        // Implicit multiplication: 2x -> 2*x, 3(x) -> 3*(x)
        expr = expr.replace(/(\\d)([a-z\\(])/g, '$1*$2'); 
        expr = expr.replace(/([a-z\\)])(\\d)/g, '$1*$2'); 
        expr = expr.replace(/(\\))(\\()/g, '$1*$2');     
        expr = expr.replace(/([a-z\\)])([a-z])/g, '$1*$2'); 
        
        // Logarithms
        expr = expr.replace(/\\blog10\\(/g, 'Math.log10(');
        expr = expr.replace(/\\blog\\(/g, 'Math.log10(');
        expr = expr.replace(/\\bln\\(/g, 'Math.log(');
        expr = expr.replace(/\\blog2\\(/g, 'Math.log2(');

        // Reciprocal Trig
        expr = expr.replace(/\\bcsc\\(/g, '(1/Math.sin(');
        expr = expr.replace(/\\bsec\\(/g, '(1/Math.cos(');
        expr = expr.replace(/\\bcot\\(/g, '(1/Math.tan(');

        // Standard Math functions
        const functions = [
            'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
            'sqrt', 'cbrt', 'abs', 'floor', 'ceil', 'round', 
            'exp', 'log10', 'log2'
        ];
        
        functions.forEach(f => {
            const reg = new RegExp(\`\\\\b\${f}\\\\(\`, 'g');
            expr = expr.replace(reg, \`Math.\${f}(\`);
        });
        
        // Constants
        expr = expr.replace(/\\bpi\\b/g, 'Math.PI');
        expr = expr.replace(/\\be\\b/g, 'Math.E');

        // Construct function
        return new Function('x', \`
            try {
                with (Math) {
                    return \${expr};
                }
            } catch (e) {
                return NaN;
            }
        \`);

    } catch (e) {
        return () => NaN;
    }
}
`;

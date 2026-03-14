/**
 * Critical Points Detection
 * Finds intersections, intercepts, and turning points on a graph
 */

import { create, all } from 'mathjs';

interface CriticalPoint {
    x: number;
    y: number;
    type: 'x-intercept' | 'y-intercept' | 'intersection' | 'turning-point';
    label: string;
}

/**
 * Detect X-intercepts (where y = 0)
 */
export function findXIntercepts(
    formula: string,
    bounds: { minX: number; maxX: number },
    tolerance: number = 0.01
): { x: number; y: number }[] {
    const math = create(all);
    const intercepts: { x: number; y: number }[] = [];
    
    try {
        const compiled = math.parse(formula).compile();
        const step = (bounds.maxX - bounds.minX) / 500;
        
        let prevY = compiled.evaluate({ x: bounds.minX });
        
        for (let x = bounds.minX + step; x <= bounds.maxX; x += step) {
            const currY = compiled.evaluate({ x });
            
            // Sign change indicates root crossing
            if (typeof prevY === 'number' && typeof currY === 'number' &&
                Number.isFinite(prevY) && Number.isFinite(currY) &&
                prevY * currY <= 0) {
                
                // Refine with binary search
                let left = x - step;
                let right = x;
                
                for (let i = 0; i < 10; i++) {
                    const mid = (left + right) / 2;
                    const midY = compiled.evaluate({ x: mid });
                    
                    if (typeof midY === 'number' && Number.isFinite(midY)) {
                        if (midY * prevY < 0) {
                            right = mid;
                        } else {
                            left = mid;
                        }
                    }
                }
                
                const rootX = (left + right) / 2;
                const rootY = compiled.evaluate({ x: rootX });
                
                if (typeof rootY === 'number' && Math.abs(rootY) < tolerance) {
                    // Avoid duplicates
                    if (!intercepts.some(pt => Math.abs(pt.x - rootX) < 0.1)) {
                        intercepts.push({ x: rootX, y: 0 });
                    }
                }
            }
            
            prevY = currY;
        }
    } catch (err) {
        console.warn('[criticalPoints] Failed to find x-intercepts:', err);
    }
    
    return intercepts;
}

/**
 * Detect Y-intercept (where x = 0)
 */
export function findYIntercept(formula: string): { x: number; y: number } | null {
    const math = create(all);
    
    try {
        const compiled = math.parse(formula).compile();
        const y = compiled.evaluate({ x: 0 });
        
        if (typeof y === 'number' && Number.isFinite(y)) {
            return { x: 0, y };
        }
    } catch (err) {
        console.warn('[criticalPoints] Failed to find y-intercept:', err);
    }
    
    return null;
}

/**
 * Detect turning points (local extrema) using derivative approximation
 */
export function findTurningPoints(
    formula: string,
    bounds: { minX: number; maxX: number },
    tolerance: number = 0.1
): { x: number; y: number; type: 'max' | 'min' }[] {
    const math = create(all);
    const points: { x: number; y: number; type: 'max' | 'min' }[] = [];
    
    try {
        const compiled = math.parse(formula).compile();
        const h = (bounds.maxX - bounds.minX) / 1000; // Small step for derivative
        
        let prevDerivative = 0;
        
        for (let x = bounds.minX + h; x < bounds.maxX - h; x += h * 10) {
            const f1 = compiled.evaluate({ x: x - h });
            const f2 = compiled.evaluate({ x: x + h });
            
            if (typeof f1 === 'number' && typeof f2 === 'number' &&
                Number.isFinite(f1) && Number.isFinite(f2)) {
                
                const derivative = (f2 - f1) / (2 * h);
                
                // Derivative changes sign = extremum
                if (prevDerivative !== 0 && 
                    Math.abs(derivative) < tolerance &&
                    prevDerivative * derivative < 0) {
                    
                    const y = compiled.evaluate({ x });
                    if (typeof y === 'number' && Number.isFinite(y)) {
                        const type = prevDerivative > 0 ? 'max' : 'min';
                        points.push({ x, y, type });
                    }
                }
                
                prevDerivative = derivative;
            }
        }
    } catch (err) {
        console.warn('[criticalPoints] Failed to find turning points:', err);
    }
    
    return points;
}

/**
 * Find intersection points between two functions
 */
export function findIntersections(
    formula1: string,
    formula2: string,
    bounds: { minX: number; maxX: number },
    tolerance: number = 0.01
): { x: number; y: number }[] {
    const math = create(all);
    const intersections: { x: number; y: number }[] = [];
    
    try {
        const compiled1 = math.parse(formula1).compile();
        const compiled2 = math.parse(formula2).compile();
        const step = (bounds.maxX - bounds.minX) / 500;
        
        let y1prev = compiled1.evaluate({ x: bounds.minX });
        let y2prev = compiled2.evaluate({ x: bounds.minX });
        let prevDiff = (typeof y1prev === 'number' && typeof y2prev === 'number') ? y1prev - y2prev : 0;
        
        for (let x = bounds.minX + step; x <= bounds.maxX; x += step) {
            const y1 = compiled1.evaluate({ x });
            const y2 = compiled2.evaluate({ x });
            
            if (typeof y1 === 'number' && typeof y2 === 'number' &&
                Number.isFinite(y1) && Number.isFinite(y2)) {
                
                const diff = y1 - y2;
                
                // Sign change indicates intersection
                if (prevDiff * diff <= 0) {
                    let left = x - step;
                    let right = x;
                    
                    for (let i = 0; i < 10; i++) {
                        const mid = (left + right) / 2;
                        const midY1 = compiled1.evaluate({ x: mid });
                        const midY2 = compiled2.evaluate({ x: mid });
                        
                        if (typeof midY1 === 'number' && typeof midY2 === 'number') {
                            if ((midY1 - midY2) * (y1 - y2) < 0) {
                                right = mid;
                            } else {
                                left = mid;
                            }
                        }
                    }
                    
                    const intX = (left + right) / 2;
                    const intY = compiled1.evaluate({ x: intX });
                    
                    if (typeof intY === 'number' && Number.isFinite(intY)) {
                        if (!intersections.some(pt => Math.abs(pt.x - intX) < 0.1)) {
                            intersections.push({ x: intX, y: intY });
                        }
                    }
                }
                
                prevDiff = diff;
            }
        }
    } catch (err) {
        console.warn('[criticalPoints] Failed to find intersections:', err);
    }
    
    return intersections;
}

/**
 * Collect all critical points for a formula
 */
export function findAllCriticalPoints(
    formula: string,
    bounds: { minX: number; maxX: number; minY: number; maxY: number }
): CriticalPoint[] {
    const points: CriticalPoint[] = [];
    
    // Find x-intercepts
    const xIntercepts = findXIntercepts(formula, bounds);
    xIntercepts.forEach(pt => {
        if (pt.y >= bounds.minY && pt.y <= bounds.maxY) {
            points.push({
                x: pt.x,
                y: pt.y,
                type: 'x-intercept',
                label: `(${pt.x.toFixed(2)}, 0)`
            });
        }
    });
    
    // Find y-intercept
    const yIntercept = findYIntercept(formula);
    if (yIntercept && 
        yIntercept.x >= bounds.minX && yIntercept.x <= bounds.maxX &&
        yIntercept.y >= bounds.minY && yIntercept.y <= bounds.maxY) {
        points.push({
            x: yIntercept.x,
            y: yIntercept.y,
            type: 'y-intercept',
            label: `(0, ${yIntercept.y.toFixed(2)})`
        });
    }
    
    // Find turning points
    const turningPoints = findTurningPoints(formula, bounds);
    turningPoints.forEach(pt => {
        if (pt.x >= bounds.minX && pt.x <= bounds.maxX &&
            pt.y >= bounds.minY && pt.y <= bounds.maxY) {
            const typeLabel = pt.type === 'max' ? 'Max' : 'Min';
            points.push({
                x: pt.x,
                y: pt.y,
                type: 'turning-point',
                label: `${typeLabel}(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`
            });
        }
    });
    
    return points;
}

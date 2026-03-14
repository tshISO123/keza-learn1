
/**
 * KezaMath Geometry Engine (v2.8)
 * Specialized for CAPS Euclidean Geometry and Manim-style Morphisms.
 * Updated to support full scientific plotting (Trig, Log, Exp).
 */

export interface Point {
    x: number;
    y: number;
}

export class GeometryEngine {
    private width: number;
    private height: number;
    private padding: number;
    private minX: number;
    private maxX: number;
    private minY: number;
    private maxY: number;
    private paddingX: number;
    private paddingY: number;
    private gridSize: number;

    constructor(width: number, height: number, bounds: { minX: number, maxX: number, minY: number, maxY: number }, padding = 40) {
        this.width = width;
        this.height = height;
        this.padding = padding;
        this.minX = bounds.minX;
        this.maxX = bounds.maxX;
        this.minY = bounds.minY;
        this.maxY = bounds.maxY;
        
        const availableWidth = width - padding * 2;
        const availableHeight = height - padding * 2;
        const size = Math.min(availableWidth, availableHeight);
        
        this.paddingX = padding;
        this.paddingY = padding;
        this.gridSize = size;
    }

    toPixels(x: number, y: number): Point {
        // Linear Mapping
        const rangeX = this.maxX - this.minX;
        const rangeY = this.maxY - this.minY;
        
        // Prevent division by zero
        if (rangeX === 0 || rangeY === 0) return { x: 0, y: 0 };
        
        const px = this.padding + ((x - this.minX) / rangeX) * (this.width - 2 * this.padding);
        const py = this.padding + ((this.maxY - y) / rangeY) * (this.height - 2 * this.padding);
        
        return { x: px, y: py };
    }

    /**
     * Inverse Mapping: Pixels -> Math Coordinates
     * Essential for Zooming into the mouse cursor position.
     */
    toLogical(x: number, y: number): Point {
        const rangeX = this.maxX - this.minX;
        const rangeY = this.maxY - this.minY;
        const availableWidth = this.width - 2 * this.padding;
        const availableHeight = this.height - 2 * this.padding;

        if (availableWidth === 0 || availableHeight === 0) return { x: 0, y: 0 };

        const logicalX = this.minX + ((x - this.padding) / availableWidth) * rangeX;
        
        // Y is inverted in screen coordinates
        const logicalY = this.maxY - ((y - this.padding) / availableHeight) * rangeY;

        return { x: logicalX, y: logicalY };
    }

    /**
     * Generates an SVG path string for various geometric primitives.
     * This is critical for Manim-style "Write" animations.
     */
    generatePath(type: string, params: any): string {
        switch (type) {
            case 'circle': {
                const center = this.toPixels(params.coords?.[0] ?? 0, params.coords?.[1] ?? 0);
                const r = (params.radius ?? 1) * (this.gridSize / (this.maxX - this.minX));
                return `M ${center.x},${center.y} m -${r},0 a ${r},${r} 0 1,0 ${r * 2},0 a ${r},${r} 0 1,0 -${r * 2},0`;
            }
            case 'line': {
                const p1 = this.toPixels(params.start?.[0] ?? 0, params.start?.[1] ?? 0);
                const p2 = this.toPixels(params.end?.[0] ?? 0, params.end?.[1] ?? 0);
                return `M ${p1.x},${p1.y} L ${p2.x},${p2.y}`;
            }
            case 'triangle': {
                const p1 = this.toPixels(params.points?.[0]?.[0] ?? 0, params.points?.[0]?.[1] ?? 0);
                const p2 = this.toPixels(params.points?.[1]?.[0] ?? 0, params.points?.[1]?.[1] ?? 0);
                const p3 = this.toPixels(params.points?.[2]?.[0] ?? 0, params.points?.[2]?.[1] ?? 0);
                return `M ${p1.x},${p1.y} L ${p2.x},${p2.y} L ${p3.x},${p3.y} Z`;
            }
            case 'rect': {
                const center = this.toPixels(params.coords?.[0] ?? 0, params.coords?.[1] ?? 0);
                const w = (params.width ?? 1) * (this.gridSize / (this.maxX - this.minX));
                const h = (params.height ?? 1) * (this.gridSize / (this.maxY - this.minY));
                return `M ${center.x - w/2},${center.y - h/2} h ${w} v ${h} h -${w} Z`;
            }
            default:
                return "";
        }
    }

    evaluateFunction(formula: string, x: number): number {
        try {
            if (!formula) return NaN;
            let expr = formula.toLowerCase()
                .replace(/y\s*=\s*/g, '')
                .replace(/f\(x\)\s*=\s*/g, '')
                .trim();
                
            // Common substitutions
            expr = expr.replace(/\^/g, '**');
            
            // Implicit multiplication: 2x -> 2*x, 3(x) -> 3*(x)
            expr = expr.replace(/(\d)([a-z\(])/g, '$1*$2'); 
            expr = expr.replace(/([a-z\)])(\d)/g, '$1*$2'); 
            expr = expr.replace(/(\))(\()/g, '$1*$2');     
            expr = expr.replace(/([a-z\)])([a-z])/g, '$1*$2'); 
            
            // Explicitly handle Logarithms BEFORE generic replace
            // log(x) -> base 10 (School Standard)
            expr = expr.replace(/\blog\(/g, 'Math.log10(');
            // ln(x) -> base e
            expr = expr.replace(/\bln\(/g, 'Math.log(');

            // Handle Reciprocal Trig Functions
            expr = expr.replace(/\bcsc\(/g, '(1/Math.sin(');
            expr = expr.replace(/\bsec\(/g, '(1/Math.cos(');
            expr = expr.replace(/\bcot\(/g, '(1/Math.tan(');

            // Map common math functions to Math object (excluding log since we handled it)
            const functions = [
                'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
                'sqrt', 'cbrt', 'abs', 'floor', 'ceil', 'round', 
                'exp'
            ];
            
            functions.forEach(f => {
                // Replace function calls ensuring we don't double replace
                const reg = new RegExp(`\\b${f}\\(`, 'g');
                expr = expr.replace(reg, `Math.${f}(`);
            });
            
            // Constants
            expr = expr.replace(/\bpi\b/g, 'Math.PI');
            expr = expr.replace(/\be\b/g, 'Math.E');

            // Construct function
            const fn = new Function('x', `
                try {
                    with (Math) {
                        return ${expr};
                    }
                } catch (e) {
                    return NaN;
                }
            `);
            
            const result = fn(x);
            
            // Ensure result is a valid number
            if (typeof result !== 'number') return NaN;
            
            return result;
        } catch (e) {
            return NaN;
        }
    }
}


export type WorkerRequest = {
    requestId: number;
    width: number;
    bounds: { minX: number; maxX: number };
    formulas: string[];
};

export type GraphFeatures = {
    roots: { x: number; y: number }[];
    extrema: { x: number; y: number }[];
    yIntercept?: { x: number; y: number };
};

export type WorkerResponse = {
    requestId: number;
    results: Record<string, Float32Array>; // Y-values mapped to pixel X indices
    features: Record<string, GraphFeatures>; // Key points for each formula
};

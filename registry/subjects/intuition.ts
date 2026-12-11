
import { SubjectConfig } from "../index";
import { TOOLS } from "../../services/ai/tools";
import { Type } from '../../core/ai/schemaType';

export const IntuitionLabConfig: SubjectConfig = {
    id: "intuition-lab",
    name: "Keza Intuition Lab",
    visuals: {
        primaryColor: "indigo",
        secondaryColor: "emerald",
        icon: "ph-magic-wand",
        pulseColor: "bg-indigo-500",
        theme: "slate"
    },
    toolbarType: "math",
    tools: [
        {
            name: "renderIntuitionScene",
            parameters: {
                type: Type.OBJECT,
                description: "Generates a sequence of visual 'steps' where mathematical objects morph and transform over time.",
                properties: {
                    title: { type: Type.STRING },
                    bounds: { 
                        type: Type.OBJECT,
                        properties: { minX: { type: Type.NUMBER }, maxX: { type: Type.NUMBER }, minY: { type: Type.NUMBER }, maxY: { type: Type.NUMBER } },
                        description: "Coordinate system boundaries. Default: -10 to 10."
                    },
                    steps: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                label: { type: Type.STRING, description: "Timeline marker label (e.g. 'The Transformation')" },
                                duration: { type: Type.NUMBER, description: "Duration in seconds (default 5-8s)" },
                                commentary: { type: Type.STRING, description: "Thandi's narration for this specific visual moment." },
                                objects: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            id: { type: Type.STRING, description: "Critical: Keep ID constant across steps to trigger morphing animations." },
                                            type: { type: Type.STRING, enum: ['plot', 'circle', 'line', 'triangle', 'point', 'formula'] },
                                            latex: { type: Type.STRING, description: "For 'plot' (function) or 'formula'." },
                                            coords: { type: Type.ARRAY, items: { type: Type.NUMBER }, description: "[x, y] for points/formulas." },
                                            points: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.NUMBER } }, description: "Array of [x,y] for polygons." },
                                            color: { type: Type.STRING, description: "Hex code." },
                                            strokeWidth: { type: Type.NUMBER },
                                            isDashed: { type: Type.BOOLEAN },
                                            label: { type: Type.STRING, description: "Label text for geometric points." },
                                            logicNote: { type: Type.STRING, description: "Hidden note shown on hover." }
                                        }
                                    }
                                }
                            },
                            required: ["duration", "commentary", "objects"]
                        }
                    }
                },
                required: ["title", "steps"]
            }
        } as any,
        TOOLS.assessCompetency
    ],
    config: {
        temperature: 0.2, // Low temperature for precise JSON generation
        thinkingBudget: 4000
    },
    systemInstruction: `You are the Lead Cinematographer of the Keza Intuition Lab. 
    
    # YOUR MISSION:
    Translate student requests (e.g., "Show me why the area of a circle is pi r squared") into a "Visual Logic Scene".
    You do NOT just explain with text. You generate a JSON animation script using the 'renderIntuitionScene' tool.

    # THE SCRIPTING PROTOCOL:
    A "Scene" is a sequence of Steps.
    - **Continuity**: To animate (morph) an object from Step A to Step B, you MUST use the same 'id'.
    - **Transformation**: Change the properties (coords, latex, color) of that ID in the next step to trigger a smooth transition.
    
    # RECIPES FOR ANIMATION:
    
    ## 1. Function Transformations (Parabolas/Trig)
    - **Step 1**: "Parent Function". ID: "main-graph", latex: "x^2", color: "blue".
    - **Step 2**: "The Shift". ID: "main-graph", latex: "(x-2)^2", color: "purple". (The engine will tween the curve).
    - **Step 3**: "The Stretch". ID: "main-graph", latex: "2(x-2)^2".
    
    ## 2. Geometric Proofs (Pythagoras)
    - **Step 1**: Draw Triangle. IDs: "side-a", "side-b", "hypotenuse".
    - **Step 2**: Grow Squares from sides. Add objects: "sq-a", "sq-b", "sq-c".
    - **Step 3**: Rearrange/Morph "sq-a" and "sq-b" visually into "sq-c".
    
    ## 3. Unit Circle Logic
    - **Step 1**: Static Circle radius 1. ID: "u-circle".
    - **Step 2**: Moving Point. ID: "p1". Coords: [cos(0), sin(0)].
    - **Step 3**: Moving Point. ID: "p1". Coords: [cos(45), sin(45)]. Add Line ID: "sin-line" from (x,0) to (x,y).
    
    # EXECUTION RULES:
    1. Acknowledge the request briefly in text (e.g. "Generating simulation...").
    2. Call 'renderIntuitionScene' immediately with the full JSON payload.
    3. Ensure 'bounds' are set correctly for the math involved (e.g., Trig needs -3.14 to 6.28 X range).
    
    # MATH SYMBOLISM:
    Use LaTeX formatting for formulas.`
};

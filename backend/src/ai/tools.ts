// Gemini function-calling tool declarations used by the backend tutor.
// Kept in sync with services/ai/tools.ts (frontend executes the resulting actions).

import { FunctionDeclaration, Type } from "@google/genai";

/**
 * PRIVATE SYSTEM TOOLS
 * Handled by actionExecutor on the frontend.
 */
export const TOOLS = {
  updateCanvas: {
    name: "updateCanvas",
    description: "Updates the high-fidelity Smart Board Viewport with specialized pedagogical renderers (Graph, Ledger, Geometry, Whiteboard).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: { 
          type: Type.STRING, 
          enum: ['scientific', 'ledger', 'trace', 'canvas', 'none'],
          description: "The renderer type: 'scientific' (Math/Science), 'ledger' (Accounting), 'trace' (IT/Variable mapping)."
        },
        title: { type: Type.STRING, description: "Display title in the glassmorphic HUD." },
        theme: { type: Type.STRING, enum: ['slate', 'paper'], description: "Visual style: Slate (Dark/Tech) or Paper (Warm/Analogue)." },
        data: { 
          type: Type.OBJECT,
          description: "Renderer-specific payload. For 'scientific': { commands: [...] }. For 'ledger': { debit: [...], credit: [...] }. For 'trace': { headers: [...], rows: [...] }.",
          properties: {
            commands: { 
              type: Type.ARRAY, 
              description: "List of drawing commands for scientific/graphing mode.",
              items: { 
                type: Type.OBJECT, 
                properties: { 
                  type: { type: Type.STRING },
                  formula: { type: Type.STRING },
                  coords: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  label: { type: Type.STRING },
                  color: { type: Type.STRING }
                } 
              } 
            },
            debit: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { amount: { type: Type.NUMBER } } } },
            credit: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { amount: { type: Type.NUMBER } } } },
            headers: { type: Type.ARRAY, items: { type: Type.STRING } },
            rows: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } },
            isGraph: { type: Type.BOOLEAN },
            logicPayload: { type: Type.OBJECT, properties: { formula: { type: Type.STRING } } }
          }
        }
      },
      required: ["mode", "data"]
    }
  },

  submitEvidence: {
    name: "submitEvidence",
    description: "Submits proof that a student has demonstrated a specific learning objective.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        topicId: { type: Type.STRING, description: "The topic/module ID or title this objective belongs to." },
        objectiveId: { type: Type.STRING, description: "The ID of the teacher-defined objective." },
        type: { 
            type: Type.STRING, 
            enum: ['quiz', 'explanation', 'canvas_interaction', 'correction'],
            description: "The type of activity that generated this evidence."
        },
        confidenceScore: { 
            type: Type.NUMBER, 
            description: "0.0 to 1.0. How strong is this evidence? (0.9 for clear explanation, 0.5 for a guess)." 
        },
        context: { type: Type.STRING, description: "Brief justification (e.g. 'Student correctly isolated X in the equation')." }
      },
      required: ["objectiveId", "type", "confidenceScore", "context"]
    }
  },

  assessCompetency: {
    name: "assessCompetency",
    description: "Evaluates student understanding. STRICT: Do not guess scores. Only identify verified objectives.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING },
        achievedObjectiveIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of objective IDs explicitly confirmed in this interaction."
        },
        misconception: { type: Type.STRING }
      },
      required: ["topic", "achievedObjectiveIds"]
    }
  },

  controlApp: {
    name: "controlApp",
    description: "Navigates the application UI or scrolls to specific sections.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, enum: ["navigate", "scroll"] },
        target: { type: Type.STRING },
        details: { type: Type.OBJECT, properties: { targetId: { type: Type.STRING } } }
      },
      required: ["action", "target"]
    }
  },

  triggerVideo: {
    name: "triggerVideo",
    description: "Triggers a specific educational video resource to be highlighted to the student.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        videoId: { type: Type.STRING, description: "The YouTube video ID or unique resource identifier." }
      },
      required: ["videoId"]
    }
  },

  googleSearch: {
    name: "googleSearch",
    description: "Performs a Google Search to retrieve recent or real-world information relevant to the current topic.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "The search query to execute." }
      },
      required: ["query"]
    }
  }
};

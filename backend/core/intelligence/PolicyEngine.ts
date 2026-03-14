
import { TutorBlock, TutorMessage } from "../../types";

export interface ActionProposal {
    strategy: string;
    reasoning: string;
    confidence: number;
    messageContent: string;
    subgoals?: string[]; // Added subgoals to interface
    toolRequest?: {
        toolName: string;
        parameters: any;
    };
    toolRequests?: {
        toolName: string;
        parameters: any;
    }[];
}

export interface SelectionResult {
    selectedAction: ActionProposal;
    blocks: TutorBlock[];
    metadata: {
        allOptions: ActionProposal[];
    };
}

/**
 * POLICY ENGINE (v2.0)
 * Prioritizes human-centric mentorship over robotic tool updates.
 */
export class PolicyEngine {
    
    public select(proposals: ActionProposal[], studentState: any, history: TutorMessage[] = []): SelectionResult {
        if (!proposals || !Array.isArray(proposals) || proposals.length === 0) {
            return this.createResult(this.getSystemFallback(), proposals || []);
        }

        // 1. Pick the proposal with the highest confidence
        const selected = proposals.reduce((prev, current) => 
            ((current.confidence || 0) > (prev.confidence || 0)) ? current : prev
        , proposals[0]);

        // 2. Ensure the message isn't robotic or empty
        let processedMessage = selected.messageContent;
        if (!processedMessage || processedMessage.length < 5) {
            // Fallback to reasoning if the AI forgot to write a message
            processedMessage = `Sawubona! Let's look at this together. ${selected.reasoning || "I'm updating the board to help us visualize the next step."}`;
        }

        // 3. Construct rich response blocks
        const blocks: TutorBlock[] = [];

        // Insert Thought Chain (Plan) if available
        if (selected.subgoals && Array.isArray(selected.subgoals) && selected.subgoals.length > 0) {
            blocks.push({
                type: 'thought_chain',
                content: selected.subgoals
            });
        }

        blocks.push({ type: 'explanation', content: processedMessage });

        return {
            selectedAction: selected,
            blocks,
            metadata: {
                allOptions: proposals
            }
        };
    }

    private createResult(selected: ActionProposal, all: ActionProposal[]): SelectionResult {
        return {
            selectedAction: selected,
            blocks: [{ type: 'explanation', content: selected.messageContent }],
            metadata: { allOptions: all }
        };
    }

    private getSystemFallback(): ActionProposal {
        return {
            strategy: 'Conversation',
            reasoning: 'Fallback',
            confidence: 1.0,
            messageContent: "Sawubona! I'm here and ready to help. What's on your mind today?"
        };
    }
}

export const policyEngine = new PolicyEngine();

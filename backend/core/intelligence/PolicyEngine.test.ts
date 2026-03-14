
import { describe, it, expect } from 'vitest';
import { policyEngine, ActionProposal } from './PolicyEngine';

describe('PolicyEngine - Pedagogical Selection', () => {
    const mockStudentState = {
        masteryScore: 45, // Struggling
        engagement: 85,   // High engagement
        turnProgress: 0.3 // Early in session
    };

    const mockProposals: ActionProposal[] = [
        {
            strategy: 'Scaffold',
            reasoning: 'Basic hint',
            confidence: 0.8,
            messageContent: "Think about the sign."
        },
        {
            strategy: 'Visual',
            reasoning: 'Show the graph',
            confidence: 0.7,
            messageContent: "Look at the turning point."
        },
        {
            strategy: 'Verification',
            reasoning: 'Give the answer',
            confidence: 0.9,
            messageContent: "The answer is x=2."
        }
    ];

    // Fix: Updated test to reflect relaxed policy where confidence is the primary selector
    it('should pick the proposal with the highest confidence', () => {
        const result = policyEngine.select(mockProposals, mockStudentState);
        // Verification has 0.9 confidence, it's the highest.
        expect(result.selectedAction.strategy).toBe('Verification');
    });

    // Fix: Removed 'overrides' property check as it doesn't exist on the relaxed PolicyEngine SelectionResult
    it('should fall back to system fallback if no valid proposals remain', () => {
        const emptyProposals: ActionProposal[] = [];
        const result = policyEngine.select(emptyProposals, mockStudentState);
        // Relaxed policy uses 'Conversation' fallback
        expect(result.selectedAction.strategy).toBe('Conversation');
        expect(result.selectedAction.reasoning).toBe('Fallback');
    });

    // Fix: Updated test to reflect that answer masking is disabled in the relaxed policy
    it('should preserve original message content without masking', () => {
        const proposalWithAnswer: ActionProposal = {
            strategy: 'Scaffold',
            reasoning: 'Testing content preservation',
            confidence: 1.0,
            messageContent: "The solution is x = 5"
        };
        const result = policyEngine.select([proposalWithAnswer], mockStudentState);
        // Masking logic was removed in relaxed PolicyEngine
        expect(result.blocks[0].content).toBe("The solution is x = 5");
    });

    it('should include all original proposals in metadata', () => {
        const result = policyEngine.select(mockProposals, mockStudentState);
        expect(result.metadata.allOptions).toHaveLength(3);
    });
});

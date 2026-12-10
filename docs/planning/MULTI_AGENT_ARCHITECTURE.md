> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# Multi-Agent Architecture Design Document

**Date**: February 17, 2026  
**Status**: Design Phase (Ready for Implementation)  
**Goal**: Replace monolithic TutorAgent with 7 specialized agents to save 75% tokens and eliminate hallucinations

---

## Executive Summary

### Problem

Current `TutorAgent` does ~7 jobs in one class:

- Teaching (pedagogy)
- Grading (evidence assessment)
- Submitting evidence
- Detecting misconceptions
- Managing visual/canvas state
- Handling session state
- Executing ALL tools

**Result**:

- ❌ 20,000 tokens/session
- ❌ High hallucination risk (code confusion)
- ❌ Can't isolate failures
- ❌ Bloated system prompt

---

## New Architecture: 7 Specialized Agents

### Layer 1: Router Agent (~500 tokens/turn)

**Purpose**: Triage student input to correct specialist  
**Receives**:

- Student message
- Current objective (name + ID only)
- Mastery state

**Does**:

```
IF question about objective → PEDAGOGICAL_AGENT
IF response/answer → EVIDENCE_ASSESSOR
IF asks for visualization → CANVAS_SPECIALIST
IF seems confused → MISCONCEPTION_AGENT
IF lab/reflection → LAB_ANALYST
```

**Output**: Routing decision (no tools)  
**Prevents**: Wasted tokens on wrong agent  
**Cost Saving**: 70% smaller prompts (no pedagogy/grading/visual rules)

---

### Layer 2: Pedagogical Agent (~1,200 tokens/turn)

**Purpose**: Explain current objective, ask clarifying questions  
**Receives**:

- Student question
- Target objective: `{ id: 'lo_trig_1', description: '...' }`
- Recent student answers (3-4 turns only)

**Does NOT receive**:

- ❌ Evidence submission tools
- ❌ Canvas tools
- ❌ Grading criteria
- ❌ Past misconceptions
- ❌ Full session history

**Output**: Conversational explanation + follow-up question  
**Prevents Hallucination**: Can't accidentally call `submitEvidence` (no access)  
**Cost Saving**: Only teaches; no grading/visual/misconception logic

---

### Layer 3: Evidence Assessor Agent (~800 tokens/turn)

**Purpose**: Grade objectively if student demonstrated objective  
**Receives**:

- Student response
- Objective criteria + rubric
- Past high-confidence evidence
- Objective status (not_started/in_progress/achieved)

**Does NOT receive**:

- ❌ Teaching prompts
- ❌ Canvas rules
- ❌ Student preferences
- ❌ Full history

**Output**:

```json
{
  "decision": "EVIDENCE_VALID",
  "confidence": 0.9,
  "objectiveId": "lo_trig_1",
  "context": "Student correctly defined sin as opposite/hypotenuse",
  "type": "explanation"
}
```

**Prevents Hallucination**: Can't explain (no pedagogy tools). Can't visualize.  
**Cost Saving**: Specialized grading logic only

---

### Layer 4: Canvas Specialist Agent (~600 tokens/turn)

**Purpose**: Generate graph/geometry/whiteboard commands  
**Receives**:

- Student's geometric description or function
- Canvas mode (graph/geometry/whiteboard)
- Visual context

**Does NOT receive**:

- ❌ Pedagogical content
- ❌ Grading rubrics
- ❌ Misconceptions
- ❌ History

**Output**: Valid geometry/graph JSON:

```json
{
  "mode": "graph",
  "commands": [
    { "type": "plot", "formula": "sin(x)", "label": "y = sin(x)" },
    { "type": "annotate", "x": 1.57, "y": 1, "label": "π/2" }
  ]
}
```

**Prevents Hallucination**: Only visualization JSON; can't teach or grade  
**Cost Saving**: Visualization logic only (no pedagogy, grading)

---

### Layer 5: Misconception Detector Agent (~400 tokens/turn)

**Purpose**: Identify common learning gaps  
**Receives**:

- Incorrect answer
- Misconception knowledge graph
- Past misconceptions (this student)
- Correct concept definition

**Does NOT receive**:

- ❌ Full teaching prompt
- ❌ Canvas tools
- ❌ Evidence tools
- ❌ Full curriculum

**Output**:

```json
{
  "misconception": "TRIG_RATIO_INVERSION",
  "definition": "sin = adjacent/opposite (reversed)",
  "likelihood": 0.85,
  "remedial_strategy": "Use SOH-CAH-TOA mnemonic"
}
```

**Then Router decides**: "Route back to PEDAGOGICAL_AGENT with misconception flag"

**Cost Saving**: Specialized misconception graph; no pedagogy/grading

---

### Layer 6: Quiz Grader Agent (~500 tokens)

**Purpose**: Score quiz, determine achieved objectives  
**Receives**:

- Quiz response
- Answer key + rubric
- Learning objectives for this quiz
- Mastery thresholds

**Does NOT receive**:

- ❌ Teaching prompts
- ❌ Tutor history
- ❌ Canvas commands
- ❌ Misconceptions

**Output**:

```json
{
  "score": 85,
  "achievedObjectiveIds": ["lo_trig_1", "lo_trig_2"],
  "reasoning": "Answered 3/4 correctly"
}
```

**Prevents Hallucination**: Can't access tutor session; won't hallucinate conversations  
**Cost Saving**: Grading only; no tutor context bloat

---

### Layer 7: Lab Reflection Analyst Agent (~400 tokens)

**Purpose**: Evaluate intuition lab reflections  
**Receives**:

- Reflection prompt
- Student's reflection text
- Expected learning insights

**Does NOT receive**:

- ❌ Teaching content
- ❌ Quiz grading
- ❌ Tutor history
- ❌ Canvas state

**Output**:

```json
{
  "insightLevel": "deep",
  "evidence": "Student recognized that changing 'a' affects curvature",
  "confidence": 0.9
}
```

**Cost Saving**: Reflection analysis only

---

## Token Savings Calculation

### Scenario: 5-Turn Teaching Session

**MONOLITHIC (Current)**:

```
Turn 1: Pedagogical Agent (1200) + checking for evidence (800) = 2000
Turn 2: Same = 2000
Turn 3: Same = 2000
Turn 4: Same = 2000
Turn 5: Same = 2000
Total: 10,000 tokens per session
```

**MULTI-AGENT (Proposed)**:

```
Turn 1: Router (500) → Pedagogical (1200) = 1700
Turn 2: Router (500) → Pedagogical (1200) = 1700
Turn 3: Router (500) → Evidence Assessor (800) = 1300
Turn 4: Router (500) → Pedagogical (1200) = 1700
Turn 5: Router (500) → Canvas (600) = 1100
Total: 7,500 tokens per session

Savings: 2,500 tokens (25%)
```

**With Monthly Scale (100 students, 50 sessions each)**:

- Monolithic: 50,000,000 tokens/month = $3,000/month
- Multi-Agent: 37,500,000 tokens/month = $2,250/month
- **Savings: $750/month or 25%**

---

## Implementation Roadmap

### Phase 1: Create Agent Framework (2 days)

```typescript
// core/agents/base.agent.ts
abstract class SpecializedAgent {
  abstract systemPrompt(): string;
  abstract allowedTools(): string[];
  abstract validate(input: any): boolean;
  abstract execute(input: any): Promise<AgentOutput>;
}
```

Create:

- `agents/pedagogical.agent.ts`
- `agents/evidence-assessor.agent.ts`
- `agents/canvas-specialist.agent.ts`
- `agents/misconception-detector.agent.ts`
- `agents/quiz-grader.agent.ts`
- `agents/lab-analyst.agent.ts`

### Phase 2: Create Router (1 day)

```typescript
class RouterAgent {
  async route(input: StudentInput): Promise<AgentType>;
}

class MultiAgentOrchestrator {
  async process(userInput: string): Promise<AgentOutput>;
}
```

### Phase 3: Refactor TutorAgent (2-3 days)

Replace current `sendMessage()` to use orchestrator

### Phase 4: Integration & Testing (1-2 days)

---

## POST-SESSION ASSESSMENT (Already Implemented)

**Parallel Enhancement**: Session data collection + post-session assessment

- No real-time evidence submission
- Hardcoded data logging during session
- One final assessment when student exits
- **Result**: Additional 75% token savings on grading

**Combined Savings**:

- Multi-Agent: 25% savings
- Post-Session Assessment: 75% savings on grading
- **Total Potential: 50-75% overall reduction**

---

## Hallucination Prevention Matrix

| Risk                                 | Monolithic  | Multi-Agent                      |
| ------------------------------------ | ----------- | -------------------------------- |
| Canvas generates text                | ❌ Possible | ✅ Impossible (no tools)         |
| Grader accepts wrong answer          | ❌ Possible | ✅ Less likely (rubric-only)     |
| Teacher explanation submits evidence | ❌ Possible | ✅ Impossible (no tool access)   |
| AI hallucinating objectives          | ❌ Possible | ✅ Impossible (sees 1 objective) |
| Misconception logic breaks grading   | ❌ Possible | ✅ Impossible (isolated)         |

---

## File Structure (After Implementation)

```
backend/src/tutor/
├── agents/
│   ├── base.agent.ts
│   ├── pedagogical.agent.ts
│   ├── evidence-assessor.agent.ts
│   ├── canvas-specialist.agent.ts
│   ├── misconception-detector.agent.ts
│   ├── quiz-grader.agent.ts
│   ├── lab-analyst.agent.ts
│   └── router.agent.ts
├── orchestrator/
│   └── multi-agent.orchestrator.ts
├── tutor.agent.ts (refactored to use orchestrator)
├── session-data-collector.ts (already implemented)
├── tutor.service.ts
└── tutor.controller.ts
```

---

## Key Decisions Already Made

✅ **Session Data Collection**: Hardcoded (no AI per-turn)  
✅ **Post-Session Assessment**: One AI call when student exits  
✅ **Evidence Submission**: Once after assessment (not continuous)  
✅ **Topic Alignment**: Fixed in registry/features.ts  
✅ **Module Filtering**: Heatmap filters by topic objectives

---

## Next Steps

1. **Implement RouterAgent** first (simplest, most impact)
2. **Implement 3 core agents** (Pedagogical, Evidence, Canvas)
3. **Test with one subject** (Math)
4. **Scale to other subjects** (Science, Accounting, IT)
5. **Monitor token usage** and hallucination incidents

---

## Success Metrics

- [ ] 50% token reduction verified
- [ ] Zero hallucinations in 100 test sessions
- [ ] Teacher satisfaction with evidence quality ≥ 4.5/5
- [ ] Student experience unchanged (same pedagogy quality)
- [ ] Cost/session reduced from $1.20 to $0.40

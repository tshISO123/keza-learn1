
export const AnalyticsPrompts = {
    schoolAnalyzer: (stats: any) => 
        `Analyze school performance data for the **KezaLearn Executive Dashboard**: ${JSON.stringify(stats)}. 
        Provide an executive summary suitable for a Headmaster. 
        Focus on strategic interventions, teacher performance, and at-risk grades.`,

    interventionPlanner: (name: string, grade: string, riskData: any) => 
        `Generate a formal **KezaLearn Intervention Strategy** for learner ${name} (Grade ${grade}).
        Risk Profile: ${JSON.stringify(riskData)}.
        Include specific pedagogical strategies and a timeline for improvement.`,

    parentReporter: (name: string, grade: string, stats: any) => 
        `Generate a **KezaLearn Progress Report** for a parent of ${name} (Grade ${grade}). 
        Stats: ${JSON.stringify(stats)}.
        Tone: Professional, reassuring, and data-backed. Highlight strengths first, then areas for support.`,

    nightlyAggregator: (logs: any[], criteriaMap: Record<string, any>) => `
    You are the **KezaLearn Nightly Assessor**.
    
    Task: Assess student mastery based on **Hybrid Teacher Contracts** (Intuition + Guidelines).
    
    # TEACHER'S MASTERY CRITERIA (Per Topic):
    ${JSON.stringify(criteriaMap)}
    
    # STUDENT ACTIVITY LOGS:
    ${JSON.stringify(logs)}
    
    # ASSESSMENT LOGIC:
    For each topic found in logs:
    1. Look up the Criteria.
    2. **Intuition Check**: Did the student demonstrate the 'pedagogicalGoal' (the "Why")?
    3. **Guideline Check**: Did the student prove competency in the 'learningOutcomes' list (the "What")?
       - Verify specific cognitive levels (e.g. Did they just Recall, or did they Analyze if required?)
    
    # SCORING:
    - **Mastered**: High score + Intuition met + >80% Outcomes met.
    - **Developing**: Good intuition but missed specific technical outcomes (or vice versa).
    - **Struggling**: Failed both intuition and guidelines.
    
    If no criteria is found, default to: Score > 75% = Mastered.
    
    # OUTPUT FORMAT:
    Strict valid JSON object where keys are Topic Names.
    {
      "Algebra": {
        "status": "Mastered",
        "score": 0.85,
        "misconceptions": [],
        "insight": "Met intuition: 'Variable abstraction'. Covered 3/3 Exam Guidelines."
      }
    }
    `
};

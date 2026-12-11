/**
 * Session Data Collector
 * 
 * Hardcoded, automatic logging of session data.
 * NO AI assessment during collection—just raw data capture.
 * Assessment happens ONCE after session ends via AssessmentAgent.
 */

export interface SessionDataPoint {
  timestamp: number;
  turn: number;
  type: 'student_response' | 'student_question' | 'ai_explanation' | 'canvas_interaction' | 'tool_call';
  content: string;
  metadata?: {
    responseTime?: number;
    confidenceIndicators?: string[];
    visualInteraction?: any;
    toolName?: string;
    description?: string;
    parameters?: any;
  };
}

export interface CollectedSessionData {
  sessionId: string;
  studentId: string;
  objectiveId: string;
  topicId: string;
  topic: string;
  startedAt: number;
  collectedDataPoints: SessionDataPoint[];
  engagement: {
    totalSeconds: number;
    activeInteractions: number;
    contentCoverage: number;
  };
}

export class SessionDataCollector {
  private data: CollectedSessionData;
  private turnCounter = 0;
  private sessionStartTime = 0;
  private interactionStartTime = 0;

  constructor(sessionId: string, studentId: string, objectiveId: string, topicId: string, topic: string) {
    this.sessionStartTime = Date.now();
    this.interactionStartTime = Date.now();
    
    this.data = {
      sessionId,
      studentId,
      objectiveId,
      topicId,
      topic,
      startedAt: this.sessionStartTime,
      collectedDataPoints: [],
      engagement: {
        totalSeconds: 0,
        activeInteractions: 0,
        contentCoverage: 0
      }
    };
  }

  /**
   * Log student response (hardcoded, no AI assessment)
   */
  logStudentResponse(content: string, responseTime?: number) {
    this.turnCounter++;
    const now = Date.now();
    const responseTimeMs = responseTime ?? (now - this.interactionStartTime);

    this.data.collectedDataPoints.push({
      timestamp: now,
      turn: this.turnCounter,
      type: 'student_response',
      content,
      metadata: { responseTime: Math.round(responseTimeMs) }
    });

    this.data.engagement.activeInteractions++;
    this.interactionStartTime = now;
  }

  /**
   * Log student question (hardcoded)
   */
  logStudentQuestion(content: string) {
    this.turnCounter++;
    this.data.collectedDataPoints.push({
      timestamp: Date.now(),
      turn: this.turnCounter,
      type: 'student_question',
      content
    });
    this.data.engagement.activeInteractions++;
  }

  /**
   * Log AI explanation (hardcoded)
   */
  logAiExplanation(content: string) {
    this.data.collectedDataPoints.push({
      timestamp: Date.now(),
      turn: this.turnCounter,
      type: 'ai_explanation',
      content
    });
  }

  /**
   * Log canvas/visual interaction (hardcoded)
   */
  logCanvasInteraction(metadata: any) {
    this.data.collectedDataPoints.push({
      timestamp: Date.now(),
      turn: this.turnCounter,
      type: 'canvas_interaction',
      content: 'Canvas interaction occurred',
      metadata
    });
    this.data.engagement.activeInteractions++;
  }

  /**
   * Log tool call executed (hardcoded)
   */
  logToolCall(toolName: string, parameters: any) {
    this.data.collectedDataPoints.push({
      timestamp: Date.now(),
      turn: this.turnCounter,
      type: 'tool_call',
      content: `Tool: ${toolName}`,
      metadata: { toolName, parameters }
    });
  }

  /**
   * Record engagement metrics (called at session end)
   */
  recordEngagement(totalSeconds: number, coverage: number) {
    this.data.engagement.totalSeconds = totalSeconds;
    this.data.engagement.contentCoverage = coverage;
  }

  /**
   * Get final collected data for post-session assessment
   */
  getCollectedData(): CollectedSessionData {
    const elapsedSeconds = (Date.now() - this.sessionStartTime) / 1000;
    
    return {
      ...this.data,
      engagement: {
        ...this.data.engagement,
        totalSeconds: Math.round(elapsedSeconds)
      }
    };
  }

  /**
   * Get session summary (for debugging/logging)
   */
  getSummary() {
    const data = this.getCollectedData();
    return {
      sessionId: data.sessionId,
      studentId: data.studentId,
      objectiveId: data.objectiveId,
      topic: data.topic,
      totalTurns: data.collectedDataPoints.length,
      totalSeconds: data.engagement.totalSeconds,
      activeInteractions: data.engagement.activeInteractions,
      dataPointsCollected: data.collectedDataPoints.length
    };
  }
}

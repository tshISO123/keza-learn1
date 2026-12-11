
import { Injectable, ForbiddenException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProgressService } from '../progress/progress.service';
import { AiService } from '../ai/ai.service';
import { MemoryService } from '../memory/memory.service';
import { PromptBuilderService } from './prompt-builder.service';
import { StartSessionDto } from './dto/tutor.dto';
import { FunctionDeclaration, Type } from '@google/genai';
import { TOOLS } from '../ai/tools';

@Injectable()
export class TutorService {
  private readonly logger = new Logger(TutorService.name);
  private model = 'gemini-3-flash-preview';

  constructor(
    private prisma: PrismaService,
    private progressService: ProgressService,
    private promptBuilder: PromptBuilderService,
    private aiService: AiService,
    private memoryService: MemoryService
  ) {}

    async startSession(userId: string, dto: StartSessionDto, organizationId?: string | null) {
    const recentThreshold = new Date(Date.now() - 30 * 60 * 1000);
    
    const existingSession = await (this.prisma as any).tutorSession.findFirst({
                where: { userId, topic: dto.topic, createdAt: { gte: recentThreshold }, ...(organizationId ? { organizationId } : {}) },
        orderBy: { createdAt: 'desc' }
    });

    if (existingSession) return { sessionId: existingSession.id, isResumed: true };

        const session = await (this.prisma as any).tutorSession.create({ data: { userId, topic: dto.topic, ...(organizationId ? { organizationId } : {}) } });
        const response = await this.generateTutorResponse(session.id, userId, dto.topic, "Session Started", false, organizationId);
    return { sessionId: session.id, response, isResumed: false };
  }

    async processUserMessage(userId: string, sessionId: string, content: string, bypassCache: boolean = false, organizationId?: string | null) {
        const session = await (this.prisma as any).tutorSession.findFirst({ where: { id: sessionId, ...(organizationId ? { organizationId } : {}) } });
    if (!session) throw new NotFoundException('Session not found.');
    if (session.userId !== userId) throw new ForbiddenException('Access denied.');

    await (this.prisma as any).tutorMessage.create({ data: { sessionId, role: 'user', content } });
        return await this.generateTutorResponse(sessionId, userId, session.topic, content, bypassCache, organizationId);
  }

  // --- TOKEN SAVER: Heuristic Guardrail ---
  private checkPhaticResponses(message: string): any[] | null {
      const lower = message.toLowerCase().trim();
      
      const greetings = ['hi', 'hello', 'hey', 'sawubona', 'molo', 'dumelang', 'greetings', 'morning', 'afternoon'];
      if (greetings.includes(lower)) {
          return [{ type: 'explanation', content: "Sawubona! I'm Thandi. Ready to learn?" }];
      }

      const closings = ['bye', 'goodbye', 'thanks', 'thank you', 'ok', 'okay', 'cool', 'sharp'];
      if (closings.includes(lower)) {
          return [{ type: 'explanation', content: "You're welcome! Keep up the great work." }];
      }
      
      const identity = ['who are you', 'what is your name'];
      if (identity.some(phrase => lower.includes(phrase))) {
           return [{ type: 'explanation', content: "I am Thandi, your AI tutor for KezaLearn." }];
      }

      return null;
  }

  private async generateTutorResponse(
    sessionId: string, 
    userId: string, 
    topic: string, 
    lastUserMessage: string,
        bypassCache: boolean = false,
        organizationId?: string | null
  ) {
    // 1. Check Phatic Guardrail (Free Response)
    const phatic = this.checkPhaticResponses(lastUserMessage);
    if (phatic) {
         // Async log but don't charge AI
         (this.prisma as any).tutorMessage.create({ data: { sessionId, role: 'assistant', content: JSON.stringify(phatic) } }).catch(() => {});
         return phatic;
    }

    // 2. Fetch User Context & Progress
    const [progress, teacherOverride, longTermMemory, history, user] = await Promise.all([
        this.progressService.getStudentProgress(userId, organizationId),
        (this.prisma as any).tutorFeedback.findFirst({ where: { userId, helpful: false, ...(organizationId ? { organizationId } : {}) }, orderBy: { createdAt: 'desc' } }),
        this.memoryService.getRelevantContext(userId, topic, lastUserMessage),
        (this.prisma as any).tutorMessage.findMany({ where: { sessionId }, orderBy: { timestamp: 'asc' }, take: 12 }),
        (this.prisma as any).user.findUnique({ where: { id: userId } })
    ]);

    // 3. Fetch Module Objectives
    let objectives = [];
    try {
        const modules = await (this.prisma as any).module.findMany({
            where: { title: { contains: topic, mode: 'insensitive' } },
            include: { learningObjectives: true }
        });
        
        if (modules.length > 0) {
            objectives = modules[0].learningObjectives.map((lo: any) => ({
                id: lo.id,
                description: lo.description,
                status: progress.objectiveProgress?.[lo.id] || 'not_started'
            }));
        }
    } catch (e) {
        this.logger.warn(`Could not fetch objectives for topic ${topic}`);
    }

    const mastery = progress.mastery.find((m: any) => m.topicId === topic);
    
    // 4. Build Prompt
    let systemPrompt = this.promptBuilder.buildSystemPrompt({
        studentName: user?.name || 'Student',
        grade: user?.grade || '10',
        subject: 'Mathematics', // Should be dynamic based on Course
        topic,
        masteryScore: mastery ? mastery.score : 0,
        recentMisconceptions: progress.misconceptions.map((m: any) => m.concept),
        teacherInstruction: teacherOverride?.comment,
        objectives: objectives
    });

    if (longTermMemory) systemPrompt += `\n\n[PAST INSIGHTS]:\n${longTermMemory}`;

    const tools = [
        TOOLS.submitEvidence, // Replaces assessCompetency for granular tracking
        TOOLS.updateCanvas
    ];

    const chatHistory = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // 5. Generate
    const result = await this.aiService.generateSafeResponse(
        organizationId ?? 'org_default',
        userId,
        this.model,
        { 
            systemInstruction: systemPrompt, 
            tools: [{ functionDeclarations: tools.map(t => ({ ...t, parameters: t.parameters as any })) }], // Type cast for GenAI SDK
            responseMimeType: 'application/json' 
        },
        chatHistory,
        lastUserMessage,
        bypassCache
    );
    
    const responseText = result.text || '[]';
    
    // 6. Async Logging
    (this.prisma as any).tutorMessage.create({ data: { sessionId, role: 'assistant', content: responseText } }).catch(() => {});

    try { return JSON.parse(responseText); } catch { return [{ type: 'explanation', content: responseText }]; }
  }

  async archiveSession(userId: string, sessionId: string, messages: any[], organizationId?: string | null) {
      const session = await (this.prisma as any).tutorSession.findFirst({ where: { id: sessionId, ...(organizationId ? { organizationId } : {}) } });
      if (!session || session.userId !== userId) {
          throw new ForbiddenException("Invalid session");
      }

      const ops = messages.map(msg => (this.prisma as any).tutorMessage.create({
          data: {
              sessionId,
              role: msg.role === 'user' ? 'user' : 'assistant',
              content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.blocks || msg.content),
              timestamp: new Date(msg.timestamp)
          }
      }));

      await (this.prisma as any).$transaction(ops);
      return { success: true };
  }

  /**
   * NEW: End session with post-session assessment
   * Called ONCE when student exits the tutor
   * 
   * Marks the session as ended. Post-session AI assessment is not implemented yet.
   */
  async endSession(userId: string, sessionId: string, objectiveId?: string, organizationId?: string | null) {
      const session = await (this.prisma as any).tutorSession.findFirst({ where: { id: sessionId, ...(organizationId ? { organizationId } : {}) } });
      if (!session || session.userId !== userId) {
          throw new ForbiddenException('Invalid session');
      }

      await (this.prisma as any).tutorSession.update({
          where: { id: sessionId },
          data: { status: 'ended' },
      });

      return { success: true, sessionId, status: 'ended' };
  }
}

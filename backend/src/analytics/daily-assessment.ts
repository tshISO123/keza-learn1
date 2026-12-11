import { Cache } from 'cache-manager';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULT_TZ = 'Africa/Johannesburg';
const SUMMARY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface DailySummaryBlock {
  text: string;
  highlights: string[];
  risks: string[];
  nextSteps: string[];
  misconceptions: string[];
}

export interface DailyStudentSummary {
  organizationId?: string | null;
  dateKey: string;
  studentId: string;
  grade?: string;
  masteryScore: number;
  skills: Record<string, string>;
  stats: {
    lessonsCompleted: number;
    quizAverage: number;
    tutorTurns: number;
  };
  topicStats: Record<string, { quizAverage: number; lessonAverage: number; tutorTurns: number }>;
  summary: DailySummaryBlock;
}

export interface DailyGradeSummary {
  organizationId?: string | null;
  dateKey: string;
  grade: string;
  stats: {
    studentCount: number;
    activeStudents: number;
    averageMastery: number;
    atRiskCount: number;
  };
  summary: DailySummaryBlock;
}

export interface DailyAssessmentOptions {
  date?: string;
  grade?: string;
  studentId?: string;
  timeZone?: string;
  organizationId?: string | null;
}

export const dailySummaryCacheKeyForStudent = (studentId: string, dateKey: string) =>
  `daily_summary:student:${studentId}:${dateKey}`;

export const dailySummaryCacheKeyForGrade = (grade: string, dateKey: string) =>
  `daily_summary:grade:${grade}:${dateKey}`;

export const dailySummaryTtlMs = () => SUMMARY_TTL_MS;

export const getDayRangeInTimeZone = (dateIso?: string, timeZone: string = DEFAULT_TZ) => {
  const referenceDate = dateIso ? new Date(dateIso) : new Date();
  const local = new Date(referenceDate.toLocaleString('en-US', { timeZone }));
  const dayStart = new Date(local);
  dayStart.setHours(0, 0, 0, 0);

  if (!dateIso) {
    dayStart.setDate(dayStart.getDate() - 1);
  }

  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone }).format(dayStart);

  return { start: dayStart, end: dayEnd, dateKey };
};

const clampText = (value: string, maxLength: number) =>
  value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;

const safeJsonParse = (value: string) => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const toMasteryLevel = (score: number) => {
  if (score >= 0.8) return 'Mastered';
  if (score >= 0.4) return 'Developing';
  if (score > 0) return 'Struggling';
  return 'Not Started';
};

const buildTranscript = (messages: Array<{ role: string; content: string }>) => {
  const rows = messages.map(msg => {
    const normalized = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content);
    return `${msg.role}: ${clampText(normalized, 400)}`;
  });

  return clampText(rows.join('\n'), 4000);
};

const buildSummaryFallback = (stats: { lessonsCompleted: number; quizAverage: number; tutorTurns: number }): DailySummaryBlock => ({
  text: stats.lessonsCompleted + stats.tutorTurns + stats.quizAverage > 0
    ? 'Daily activity logged. Review engagement and focus on steady progress.'
    : 'No activity recorded for this day.',
  highlights: [],
  risks: stats.lessonsCompleted + stats.tutorTurns + stats.quizAverage > 0 ? [] : ['No learning activity recorded.'],
  nextSteps: stats.lessonsCompleted + stats.tutorTurns + stats.quizAverage > 0
    ? ['Encourage a short practice session tomorrow.']
    : ['Schedule a quick check-in with the learner.'],
  misconceptions: []
});

const summarizeWithAi = async (
  aiService: AiService,
  prompt: string,
  fallback: DailySummaryBlock,
  organizationId?: string | null
): Promise<DailySummaryBlock> => {
  try {
    const response = await aiService.generateSafeResponse(
      organizationId ?? 'org_default',
      'daily_assessor',
      'gemini-3-flash-preview',
      { responseMimeType: 'application/json', maxOutputTokens: 600 },
      [],
      prompt
    );

    const parsed = safeJsonParse(response.text || '') || {};
    return {
      text: parsed.text || fallback.text,
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : fallback.highlights,
      risks: Array.isArray(parsed.risks) ? parsed.risks : fallback.risks,
      nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps : fallback.nextSteps,
      misconceptions: Array.isArray(parsed.misconceptions) ? parsed.misconceptions : fallback.misconceptions
    };
  } catch {
    return fallback;
  }
};

const persistStudentSummary = async (
  prisma: PrismaService,
  summary: DailyStudentSummary
) => {
  try {
    const data = {
      grade: summary.grade,
      mastery: summary.masteryScore,
      skills: summary.skills,
      stats: summary.stats,
      summary: summary.summary,
      organizationId: summary.organizationId ?? null
    };

    if (summary.organizationId) {
      await (prisma as any).dailyStudentSummary.upsert({
        where: {
          organizationId_studentId_dateKey: {
            organizationId: summary.organizationId,
            studentId: summary.studentId,
            dateKey: summary.dateKey
          }
        },
        update: data,
        create: {
          dateKey: summary.dateKey,
          studentId: summary.studentId,
          ...data
        }
      });
      return;
    }

    const existing = await (prisma as any).dailyStudentSummary.findFirst({
      where: { studentId: summary.studentId, dateKey: summary.dateKey }
    });

    if (existing) {
      await (prisma as any).dailyStudentSummary.update({
        where: { id: existing.id },
        data
      });
      return;
    }

    await (prisma as any).dailyStudentSummary.create({
      data: {
        dateKey: summary.dateKey,
        studentId: summary.studentId,
        ...data
      }
    });
  } catch {
    // Ignore persistence failures to keep assessment flow alive.
  }
};

const persistGradeSummary = async (
  prisma: PrismaService,
  summary: DailyGradeSummary
) => {
  try {
    const data = {
      stats: summary.stats,
      summary: summary.summary,
      organizationId: summary.organizationId ?? null
    };

    if (summary.organizationId) {
      await (prisma as any).dailyGradeSummary.upsert({
        where: {
          organizationId_grade_dateKey: {
            organizationId: summary.organizationId,
            grade: summary.grade,
            dateKey: summary.dateKey
          }
        },
        update: data,
        create: {
          dateKey: summary.dateKey,
          grade: summary.grade,
          ...data
        }
      });
      return;
    }

    const existing = await (prisma as any).dailyGradeSummary.findFirst({
      where: { grade: summary.grade, dateKey: summary.dateKey }
    });

    if (existing) {
      await (prisma as any).dailyGradeSummary.update({
        where: { id: existing.id },
        data
      });
      return;
    }

    await (prisma as any).dailyGradeSummary.create({
      data: {
        dateKey: summary.dateKey,
        grade: summary.grade,
        ...data
      }
    });
  } catch {
    // Ignore persistence failures to keep assessment flow alive.
  }
};

export const buildDailyStudentSummary = async (
  prisma: PrismaService,
  aiService: AiService,
  options: { studentId: string; dateKey: string; start: Date; end: Date; organizationId?: string | null }
): Promise<DailyStudentSummary> => {
  const { studentId, dateKey, start, end, organizationId } = options;

  const student = await (prisma as any).user.findFirst({
    where: { id: studentId, ...(organizationId ? { organizationId } : {}) },
    select: { grade: true }
  });

  const [topicMastery, lessonCompletions, quizAttempts, tutorSessions, misconceptions] = await Promise.all([
    (prisma as any).topicMastery.findMany({
      where: { userId: studentId, ...(organizationId ? { organizationId } : {}) },
      select: { topicId: true, score: true }
    }).catch(() => []),
    (prisma as any).lessonCompletion.findMany({
      where: { userId: studentId, createdAt: { gte: start, lt: end }, ...(organizationId ? { organizationId } : {}) },
      select: { topicId: true, score: true }
    }).catch(() => []),
    (prisma as any).quizAttempt.findMany({
      where: { studentId, submittedAt: { gte: start, lt: end }, gradeStatus: 'graded', ...(organizationId ? { organizationId } : {}) },
      select: { quizId: true, score: true }
    }).catch(() => []),
    (prisma as any).tutorSession.findMany({
      where: { userId: studentId, createdAt: { gte: start, lt: end }, ...(organizationId ? { organizationId } : {}) },
      select: { id: true, topic: true }
    }).catch(() => []),
    (prisma as any).studentMisconception.findMany({
      where: { userId: studentId, createdAt: { gte: start, lt: end }, ...(organizationId ? { organizationId } : {}) },
      select: { concept: true }
    }).catch(() => [])
  ]);

  const quizIds = quizAttempts.map((attempt: any) => attempt.quizId).filter(Boolean);
  const quizzes = quizIds.length
    ? await (prisma as any).quiz.findMany({
        where: { id: { in: quizIds }, ...(organizationId ? { organizationId } : {}) },
        select: { id: true, topic: true }
      }).catch(() => [])
    : [];

  const quizTopicMap = new Map<string, string>(quizzes.map((quiz: any) => [quiz.id, quiz.topic] as [string, string]));

  const tutorSessionIds = tutorSessions.map((session: any) => session.id).filter(Boolean);
  const tutorMessages = tutorSessionIds.length
    ? await (prisma as any).tutorMessage.findMany({
        where: { sessionId: { in: tutorSessionIds }, timestamp: { gte: start, lt: end } },
        orderBy: { timestamp: 'asc' },
        select: { role: true, content: true, sessionId: true }
      }).catch(() => [])
    : [];

  const transcript = buildTranscript(tutorMessages);

  const topicStats: Record<string, { quizScores: number[]; lessonScores: number[]; tutorTurns: number }> = {};

  lessonCompletions.forEach((entry: any) => {
    const bucket = topicStats[entry.topicId] || { quizScores: [], lessonScores: [], tutorTurns: 0 };
    bucket.lessonScores.push(entry.score || 0);
    topicStats[entry.topicId] = bucket;
  });

  quizAttempts.forEach((attempt: any) => {
    const topicId = quizTopicMap.get(attempt.quizId) || 'General';
    const bucket = topicStats[topicId] || { quizScores: [], lessonScores: [], tutorTurns: 0 };
    bucket.quizScores.push(attempt.score || 0);
    topicStats[topicId] = bucket;
  });

  tutorSessions.forEach((session: any) => {
    const topicId = session.topic || 'General';
    const bucket = topicStats[topicId] || { quizScores: [], lessonScores: [], tutorTurns: 0 };
    const sessionTurns = tutorMessages.filter(
      (msg: any) => msg.sessionId === session.id && msg.role === 'user'
    ).length;
    bucket.tutorTurns += sessionTurns;
    topicStats[topicId] = bucket;
  });

  const formattedTopicStats: Record<string, { quizAverage: number; lessonAverage: number; tutorTurns: number }> = {};

  Object.entries(topicStats).forEach(([topicId, stats]) => {
    const quizAverage = stats.quizScores.length
      ? stats.quizScores.reduce((sum, value) => sum + value, 0) / stats.quizScores.length
      : 0;
    const lessonAverage = stats.lessonScores.length
      ? stats.lessonScores.reduce((sum, value) => sum + value, 0) / stats.lessonScores.length
      : 0;
    formattedTopicStats[topicId] = {
      quizAverage,
      lessonAverage,
      tutorTurns: stats.tutorTurns
    };
  });

  const masteryScores = topicMastery.map((entry: any) => entry.score || 0);
  const masteryScore = masteryScores.length
    ? Math.round((masteryScores.reduce((sum, value) => sum + value, 0) / masteryScores.length) * 100)
    : 0;

  const skills = topicMastery.reduce((acc: Record<string, string>, entry: any) => {
    acc[entry.topicId] = toMasteryLevel(entry.score || 0);
    return acc;
  }, {});

  const tutorTurns = tutorMessages.filter((msg: any) => msg.role === 'user').length;
  const quizAverage = quizAttempts.length
    ? quizAttempts.reduce((sum: number, value: any) => sum + (value.score || 0), 0) / quizAttempts.length
    : 0;

  const stats = {
    lessonsCompleted: lessonCompletions.length,
    quizAverage,
    tutorTurns
  };

  const fallback = buildSummaryFallback(stats);

  const prompt = `You are the KezaLearn Daily Assessor. Summarize the learner's day for a teacher.
Return JSON with keys: text, highlights, risks, nextSteps, misconceptions.

Activity stats: ${JSON.stringify(stats)}
Topic stats: ${JSON.stringify(formattedTopicStats)}
Misconceptions: ${JSON.stringify(misconceptions.map((m: any) => m.concept))}
Transcript: ${transcript}`;

  const summary = await summarizeWithAi(aiService, prompt, fallback, organizationId);

  return {
    organizationId,
    dateKey,
    studentId,
    grade: student?.grade,
    masteryScore,
    skills,
    stats,
    topicStats: formattedTopicStats,
    summary: {
      ...summary,
      misconceptions: summary.misconceptions.length
        ? summary.misconceptions
        : misconceptions.map((item: any) => item.concept).filter(Boolean)
    }
  };
};

export const buildDailyGradeSummary = async (
  prisma: PrismaService,
  aiService: AiService,
  options: { grade: string; dateKey: string; start: Date; end: Date; organizationId?: string | null }
): Promise<DailyGradeSummary> => {
  const { grade, dateKey, start, end, organizationId } = options;

  const students = await (prisma as any).user.findMany({
    where: { role: 'STUDENT', grade, ...(organizationId ? { organizationId } : {}) },
    select: { id: true }
  });

  if (!students.length) {
    return {
      dateKey,
      grade,
      stats: { studentCount: 0, activeStudents: 0, averageMastery: 0, atRiskCount: 0 },
      summary: buildSummaryFallback({ lessonsCompleted: 0, quizAverage: 0, tutorTurns: 0 })
    };
  }

  const summaries = await Promise.all(
    students.map((student: any) =>
      buildDailyStudentSummary(prisma, aiService, { studentId: student.id, dateKey, start, end, organizationId })
    )
  );

  const averageMastery = summaries.length
    ? summaries.reduce((sum, summary) => sum + summary.masteryScore, 0) / summaries.length
    : 0;

  const activeStudents = summaries.filter(
    summary => summary.stats.lessonsCompleted + summary.stats.tutorTurns + summary.stats.quizAverage > 0
  ).length;

  const atRiskCount = summaries.filter(summary => summary.masteryScore < 40).length;

  const aggregateStats = {
    studentCount: summaries.length,
    activeStudents,
    averageMastery: Math.round(averageMastery),
    atRiskCount
  };

  const fallback = {
    text: `Daily summary for Grade ${grade}.`,
    highlights: [],
    risks: atRiskCount > 0 ? [`${atRiskCount} learners flagged for support.`] : [],
    nextSteps: ['Review engagement and assign targeted practice.'],
    misconceptions: []
  };

  const prompt = `You are the KezaLearn Daily Assessor. Summarize the grade-level activity for teachers.
Return JSON with keys: text, highlights, risks, nextSteps, misconceptions.

Aggregate stats: ${JSON.stringify(aggregateStats)}
Student notes: ${JSON.stringify(
    summaries.slice(0, 10).map(summary => ({
      masteryScore: summary.masteryScore,
      highlights: summary.summary.highlights,
      risks: summary.summary.risks,
      misconceptions: summary.summary.misconceptions
    }))
  )}`;

  const summary = await summarizeWithAi(aiService, prompt, fallback, organizationId);

  return {
    organizationId,
    dateKey,
    grade,
    stats: aggregateStats,
    summary
  };
};

export const runDailyAssessment = async (
  prisma: PrismaService,
  aiService: AiService,
  cacheManager: Cache,
  options: DailyAssessmentOptions
) => {
  const { date, grade, studentId, timeZone, organizationId } = options;
  const { start, end, dateKey } = getDayRangeInTimeZone(date, timeZone || DEFAULT_TZ);

  if (studentId) {
    const summary = await buildDailyStudentSummary(prisma, aiService, { studentId, dateKey, start, end, organizationId });
    await cacheManager.set(`daily_summary:student:${organizationId ?? 'global'}:${studentId}:${dateKey}`, summary, SUMMARY_TTL_MS);
    await persistStudentSummary(prisma, summary);
    return { dateKey, studentSummaries: [summary], gradeSummaries: [] };
  }

  if (grade) {
    const gradeSummary = await buildDailyGradeSummary(prisma, aiService, { grade, dateKey, start, end, organizationId });
    await cacheManager.set(`daily_summary:grade:${organizationId ?? 'global'}:${grade}:${dateKey}`, gradeSummary, SUMMARY_TTL_MS);
    await persistGradeSummary(prisma, gradeSummary);
    return { dateKey, studentSummaries: [], gradeSummaries: [gradeSummary] };
  }

  const students = await (prisma as any).user.findMany({
    where: { role: 'STUDENT', ...(organizationId ? { organizationId } : {}) },
    select: { id: true, grade: true }
  });

  const summaries = await Promise.all(
    students.map((student: any) =>
      buildDailyStudentSummary(prisma, aiService, { studentId: student.id, dateKey, start, end, organizationId })
    )
  );

  const grades = Array.from(new Set(students.map((student: any) => student.grade).filter(Boolean)));
  const gradeSummaries = await Promise.all(
    grades.map((gradeValue: string) =>
      buildDailyGradeSummary(prisma, aiService, { grade: gradeValue, dateKey, start, end, organizationId })
    )
  );

  await Promise.all(
    summaries.map(summary =>
      cacheManager.set(`daily_summary:student:${organizationId ?? 'global'}:${summary.studentId}:${dateKey}`, summary, SUMMARY_TTL_MS)
    )
  );

  await Promise.all(
    summaries.map(summary => persistStudentSummary(prisma, summary))
  );

  await Promise.all(
    gradeSummaries.map(summary =>
      cacheManager.set(`daily_summary:grade:${organizationId ?? 'global'}:${summary.grade}:${dateKey}`, summary, SUMMARY_TTL_MS)
    )
  );

  await Promise.all(
    gradeSummaries.map(summary => persistGradeSummary(prisma, summary))
  );

  return { dateKey, studentSummaries: summaries, gradeSummaries };
};

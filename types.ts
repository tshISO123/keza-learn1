
export enum UserRole {
    ADMIN = 'ADMIN',
    HEADMASTER = 'HEADMASTER',
    TEACHER = 'TEACHER',
    PARENT = 'PARENT',
    STUDENT = 'STUDENT'
}

export enum MasteryLevel {
    GREEN = 'Mastered', // > 80%
    YELLOW = 'Developing', // 40-79%
    RED = 'Struggling', // < 40%
    NOT_STARTED = 'Not Started'
}

export type VoiceId = 'Kore' | 'Charon' | 'Puck' | 'Fenrir' | 'Zephyr';

export enum BloomLevel {
    Remember = 'Remember',
    Understand = 'Understand',
    Apply = 'Apply',
    Analyze = 'Analyze',
    Evaluate = 'Evaluate',
    Create = 'Create'
}

export interface User {
    id: string;
    username: string;
    name: string;
    role: UserRole;
    grade?: string;
    subject?: string;
    profilePicture?: string;
    isApproved?: boolean;
    childrenIds?: string[];
    kezaCoins?: number;
    inventory?: string[];
    unlockedVoices?: VoiceId[];
    activeVoice?: VoiceId;
    language?: string;
    isSchoolLinked?: boolean;
}

export interface ActivityLog {
    id: string;
    timestamp: number;
    type: 'QUIZ' | 'VIDEO' | 'TUTOR' | 'LAB';
    topicId: string;
    itemId?: string; 
    score?: number; 
    details?: string; 
    detectedMisconception?: string; 
}

export interface EngagementMetrics {
    topicId: string;
    totalSeconds: number;      
    activeInteractions: number; 
    contentCoverage: number;    
    lastInteraction: number;
}

export interface EngagementThreshold {
    minSeconds: number;       
    minInteractions: number;   
    minCoverage: number;       
}

export interface DailySummary {
    dateKey: string;
    createdAt?: string;
    updatedAt?: string;
    summary: {
        text: string;
        highlights: string[];
        risks: string[];
        nextSteps: string[];
        misconceptions: string[];
    };
    stats: {
        lessonsCompleted: number;
        quizAverage: number;
        tutorTurns: number;
    };
}

export type EvidenceType = 'quiz' | 'explanation' | 'canvas_interaction' | 'correction';

export interface ObjectiveEvidence {
    id: string;
    objectiveId: string;
    timestamp: number;
    type: EvidenceType;
    confidenceScore: number; 
    engagementSnapshot?: EngagementMetrics; 
    context: string; 
    artifactId?: string; 
}

export interface Student extends User {
    engagementScore: number;
    /** Set when a headmaster assigns a teacher-led intervention. */
    intervention?: { teacherId: string; teacherName: string; plan?: string; assignedAt: number };
    // Derived strictly from objectiveProgress count
    masteryScore: number; 
    skills: Record<string, MasteryLevel | string>;
    
    // Source of Truth for Mastery
    objectiveProgress: Record<string, 'not_started' | 'in_progress' | 'achieved'>; 
    
    evidenceLedger: ObjectiveEvidence[];
    topicEngagement: Record<string, EngagementMetrics>;

    assignments: any[];
    sync?: {
        status: SyncStatus;
        version: number;
        lastSyncedAt: number;
    };
    lastActive?: number;
    memoryBank?: any[];
    dailyActivityLog: ActivityLog[]; 
    lastAnalysisDate?: number; 
    dailySummary?: DailySummary;
    
    usageLogs?: {
        id: string;
        date: number;
        duration: number; 
        activityType: string;
    }[];
}

export interface Course {
    id: string;
    title: string;
    subject: string;
    grade: string;
    teacherName: string;
    imageUrl: string;
    curriculumStandard: string | CurriculumStandard;
    modules: Module[];
    announcements: Announcement[];
    enrollments: Enrollment[];
}

export interface Enrollment {
    studentId: string;
    studentName: string;
    status: 'pending' | 'approved' | 'rejected';
    date: string;
}

export interface LearningObjective {
    id: string;
    description: string; 
    bloomLevel: BloomLevel;
    requiredForMastery: boolean;
}

export interface Module {
    id: string;
    title: string;
    description: string;
    status: 'draft' | 'published'; 
    completedCount: number;
    totalCount: number;
    imageUrl?: string;
    items: ModuleItem[];
    learningObjectives: LearningObjective[];
    engagementThresholds?: EngagementThreshold;
}

export interface ModuleItem {
    id: string;
    title: string;
    type: 'video' | 'quiz' | 'note' | 'file' | 'ai_lesson' | 'intuition_lab' | 'graphing_lab' | 'past_paper';
    content?: string;
    quizData?: QuizQuestion[];
    linkedObjectiveIds?: string[];
    linkedQuizId?: string; // Links this item to a formal Quiz record
}

export interface LabAssignmentConfig {
    prompt?: string;
    preset?: string;
    reflectionPrompt?: string;
    objectiveId?: string;
}

export interface QuizQuestion {
    question: string;
    type: 'mcq' | 'open';
    options?: string[];
    correctIndex?: number;
    answer?: string; 
    marks?: number;
    // Critical for objective-based grading
    linkedObjectiveId?: string; 
}

export interface AssessmentResult {
    totalScore: number;
    totalMarks: number;
    studentMarks: number;
    feedback: string;
    // The only way to update mastery
    achievedObjectiveIds: string[]; 
    
    // DEPRECATED: Legacy direct score updates are ignored by new pipeline
    masteryUpdate?: {
        bloomLevel: BloomLevel;
        difficulty: string;
        scoreChange: number;
    };

    questionFeedback: {
        index: number;
        score: number;
        feedback: string;
        correct: boolean;
    }[];
}

export interface Subject {
    id: string;
    name: string;
    grade_range: string;
    phase: string;
    curriculum_standard: string;
    strands: any[];
}

export interface SchoolEvent {
    id: string;
    title: string;
    date: string;
    type: 'meeting' | 'exam' | 'holiday' | 'sport';
    description: string;
}

export interface Announcement {
    id: string;
    title: string;
    content: string;
    author: string;
    date: string;
    targetRoles?: UserRole[];
    targetGrades?: string[];
}

export interface PastPaper {
    id: string;
    title: string;
    subject: string;
    grade: string;
    year: number;
    term: string;
    type: 'question_paper' | 'memo' | 'guide';
    url: string;
    uploadedBy: string;
    dateAdded: string;
    size?: string;
}

export interface UiTrigger {
    id: string;
    action: string;
    target: string;
    params?: any;
}

export interface TutorMessage {
    id: string;
    sender: 'user' | 'ai' | 'system';
    role: 'user' | 'model' | 'system';
    text: string;
    blocks: TutorBlock[];
    timestamp: number;
    isStreaming?: boolean;
    reasoning?: string;
    image?: string; 
}

export interface TutorBlock {
    type: 'explanation' | 'step' | 'math' | 'visual' | 'question' | 'buttons' | 'whiteboard' | 'example' | 'hint' | 'thought_chain';
    content: any;
}

export interface CanvasState {
    mode: 'scientific' | 'ledger' | 'trace' | 'canvas' | 'none' | 'whiteboard' | 'graph' | 'geometry' | 'multi' | 'intuition' | 'svg-scientific';
    data: any;
    title?: string;
    scene?: any;
}

export interface TutorState {
    studentId: string;
    // DEPRECATED: Raw mastery map. Use Student.objectiveProgress instead.
    mastery: Record<string, TopicMastery>;
}

export interface TopicMastery {
    topicId: string;
    // derived score
    score: number;
    difficulty: string;
    lastInteracted: number;
    sync?: {
        status: SyncStatus;
        version: number;
        lastSyncedAt: number;
    };
    misconceptions?: string[];
    history?: {
        date: number;
        score: number;
    }[];
}

export type SyncStatus = 'synced' | 'pending' | 'conflict' | 'stale';

export interface InventoryItem {
    id: string;
    name: string;
    icon: string;
    cost: number;
    type: 'aura' | 'pet' | 'hat' | 'voice';
    voiceId?: string;
}

export interface SubjectToolInventoryRecord {
    id: string;
    label: string;
    description: string;
    allowedSubjects: string[];
    defaultSubjects: string[];
    enabled?: boolean;
}

export interface CourseSubjectToolAssignment {
    courseId: string;
    subjectId: string;
    toolIds: string[];
    updatedAt: number;
    updatedBy?: string;
}

export type CurriculumStandard = 'CAPS' | 'IEB' | 'Cambridge';

export interface ChatMessage {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: number;
    reasoning?: string;
}

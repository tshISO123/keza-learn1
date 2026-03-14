
import { Subject, Student, User, Course, SchoolEvent, ChatMessage, UserRole, MasteryLevel, ActivityLog } from '../types';

// --- RICH AI CONTENT EXAMPLES ---
// This simulates what the AI generates for a "Note" or "Lesson"
const AI_MATH_TRIG_LESSON = JSON.stringify({
    title: "Trigonometric Functions: The Sine Wave",
    description: "An interactive deep-dive into y = sin(theta), exploring amplitude, period, and shifts.",
    subject: "graphing-lab", // Triggers the Graphing Tutor view
    isInteractive: true,
    sessionId: "demo-session-trig",
    slides: [
        {
            title: "The Basic Sine Curve",
            content: "The sine function, written as $$y = \\sin(\\theta)$$, is a periodic function. It oscillates between -1 and 1. \n\n**Key Properties:**\n- **Amplitude:** 1\n- **Period:** 360°\n- **Domain:** $$\\theta \\in [0, 360]$$\n\nLet's visualize this on the board.",
            visualType: "svg",
            visualData: `<svg viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg" class="w-full h-full"><path d="M 0 100 Q 100 0 200 100 T 400 100" fill="none" stroke="#6366f1" stroke-width="4"/><line x1="0" y1="100" x2="400" y2="100" stroke="#cbd5e1" stroke-width="2"/><circle cx="100" cy="10" r="4" fill="#10b981"/><text x="110" y="20" font-size="12" fill="#1e293b">Max (90°, 1)</text></svg>`,
            notes: "Ask students to identify the turning points."
        },
        {
            title: "Changing Amplitude (a)",
            content: "In the equation $$y = a \\sin(\\theta)$$, the variable **'a'** controls the vertical stretch.\n\nIf $$a = 2$$, the graph reaches a maximum of 2 and a minimum of -2.\n\n### Interactive Task:\nOpen the **Graphing Lab** and plot $$y = 2\\sin(x)$$ to see the difference.",
            visualType: "image",
            visualData: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop"
        }
    ]
});

const AI_PHYSICS_NOTE = `
## Newton's Second Law of Motion

**Definition**: The net force acting on an object is equal to the rate of change of momentum of the object in the direction of the net force.

### Formula
$$F_{net} = ma$$

Where:
*   **$F_{net}$** is the net force (Newtons, N)
*   **$m$** is the mass (kg)
*   **$a$** is acceleration ($m/s^2$)

### Real World Example
Imagine pushing a trolley.
1.  If you push harder (**Force** increases), it speeds up faster (**Acceleration** increases).
2.  If the trolley is full of bricks (**Mass** increases), you need more force to get the same acceleration.
`;

export const MOCK_SUBJECTS: Subject[] = [
    // ... (Keep existing Subjects, they are fine structure-wise, just ensure IDs match courses below)
    {
        id: 'sub-math-10',
        name: 'Mathematics',
        phase: 'FET',
        grade_range: '10-12',
        curriculum_standard: 'CAPS',
        strands: [] // Populated dynamically in app usually
    }
];

// --- 7 SUBJECTS FOR LETHABO ---
export const MOCK_COURSES: Course[] = [
  // 1. MATHEMATICS (The Hero Course)
  {
    id: 'c1',
    title: 'Grade 10 Mathematics',
    subject: 'Mathematics',
    grade: '10',
    teacherName: 'Mr. Dlamini',
    imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        {
            id: 'm1',
            title: 'Trigonometry',
            description: 'Ratios, special angles, and graphs.',
            completedCount: 2,
            totalCount: 5,
            imageUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop',
            status: 'published',
            learningObjectives: [
                { id: 'lo_trig_1', description: 'Student can define sin, cos, tan ratios', bloomLevel: 'Remember', requiredForMastery: true },
                { id: 'lo_trig_2', description: 'Student can sketch sine and cosine graphs', bloomLevel: 'Apply', requiredForMastery: true }
            ],
            engagementThresholds: { minSeconds: 300, minInteractions: 5, minCoverage: 0.5 },
            items: [
                { id: 'mi1', title: 'Intro to Trig Ratios', type: 'note', content: '## SOH CAH TOA\n\n- **Sin** = Opposite / Hypotenuse\n- **Cos** = Adjacent / Hypotenuse\n- **Tan** = Opposite / Adjacent' },
                { id: 'mi2', title: 'The Sine Graph Masterclass', type: 'ai_lesson', content: AI_MATH_TRIG_LESSON },
                { id: 'mi3', title: 'Quiz: Special Angles', type: 'quiz', content: 'Assessment', quizData: [
                    { question: 'What is the value of $$\\sin(30^\\circ)$$?', type: 'mcq', options: ['0.5', '1', '0.866'], correctIndex: 0, marks: 2 },
                    { question: 'Solve for x: $$\\tan(x) = 1$$ (acute angle)', type: 'mcq', options: ['30', '45', '60'], correctIndex: 1, marks: 3 }
                ]}
            ]
        },
        {
            id: 'm2',
            title: 'Euclidean Geometry',
            description: 'Triangles, quadrilaterals, and proofs.',
            completedCount: 4,
            totalCount: 4,
            imageUrl: 'https://images.unsplash.com/photo-1596495578065-6e0763fa1178?w=800&auto=format&fit=crop',
            status: 'published',
            learningObjectives: [],
            items: []
        }
    ],
    announcements: [
        { id: 'ann1', title: 'Trig Test Postponed', content: 'The trigonometry assessment has been moved to Friday due to the sports day.', date: '2024-05-10', author: 'Mr. Dlamini' }
    ],
    enrollments: [
        { studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' },
        { studentId: 'u4', studentName: 'Sipho N.', status: 'approved', date: '2024-01-15' },
        { studentId: 'u5', studentName: 'Sarah J.', status: 'approved', date: '2024-01-15' },
        { studentId: 'u6', studentName: 'Thabo K.', status: 'approved', date: '2024-01-15' },
        { studentId: 'u7', studentName: 'Jessica V.', status: 'approved', date: '2024-01-15' }
    ]
  },
  // 2. PHYSICAL SCIENCES
  {
    id: 'c2',
    title: 'Grade 10 Physical Sciences',
    subject: 'Physical Sciences',
    grade: '10',
    teacherName: 'Ms. Naidoo',
    imageUrl: 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        {
             id: 'm_phys_1', title: 'Mechanics: Motion', description: 'Velocity, acceleration, and graphs.', completedCount: 1, totalCount: 10, status: 'published',
             items: [{ id: 'mi_p1', title: 'Newtons Laws Note', type: 'note', content: AI_PHYSICS_NOTE }],
             learningObjectives: [],
             imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&auto=format&fit=crop'
        }
    ],
    announcements: [],
    enrollments: [{ studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' }]
  },
  // 3. ACCOUNTING
  {
    id: 'c3',
    title: 'Grade 10 Accounting',
    subject: 'Accounting',
    grade: '10',
    teacherName: 'Mrs. Van Der Merwe',
    imageUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        { id: 'm_acc_1', title: 'General Ledger', description: 'Postings and balancing.', completedCount: 3, totalCount: 6, status: 'published', items: [], learningObjectives: [], imageUrl: 'https://images.unsplash.com/photo-1554224154-260327c00c4b?w=800&auto=format&fit=crop' }
    ],
    announcements: [],
    enrollments: [{ studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' }]
  },
  // 4. INFORMATION TECHNOLOGY
  {
    id: 'c4',
    title: 'Grade 10 I.T.',
    subject: 'Information Technology',
    grade: '10',
    teacherName: 'Mr. Smith',
    imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        { id: 'm_it_1', title: 'Delphi Programming', description: 'Basic syntax and loops.', completedCount: 8, totalCount: 8, status: 'published', items: [], learningObjectives: [], imageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop' }
    ],
    announcements: [],
    enrollments: [{ studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' }]
  },
  // 5. ENGLISH HOME LANGUAGE
  {
    id: 'c5',
    title: 'Grade 10 English HL',
    subject: 'English',
    grade: '10',
    teacherName: 'Mrs. Khumalo',
    imageUrl: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        { id: 'm_eng_1', title: 'Poetry Analysis', description: 'Metaphor, simile, and tone.', completedCount: 2, totalCount: 4, status: 'published', items: [], learningObjectives: [], imageUrl: 'https://images.unsplash.com/photo-1474932430478-367dbb6832c1?w=800&auto=format&fit=crop' }
    ],
    announcements: [],
    enrollments: [{ studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' }]
  },
  // 6. AFRIKAANS FAL
  {
    id: 'c6',
    title: 'Grade 10 Afrikaans FAL',
    subject: 'Afrikaans',
    grade: '10',
    teacherName: 'Mr. Venter',
    imageUrl: 'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        { id: 'm_afr_1', title: 'Taal en Struktuur', description: 'Meervoude en verkleinwoorde.', completedCount: 5, totalCount: 10, status: 'published', items: [], learningObjectives: [], imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop' }
    ],
    announcements: [],
    enrollments: [{ studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' }]
  },
  // 7. LIFE ORIENTATION
  {
    id: 'c7',
    title: 'Grade 10 Life Orientation',
    subject: 'Life Orientation',
    grade: '10',
    teacherName: 'Mrs. Dube',
    imageUrl: 'https://images.unsplash.com/photo-1571260899304-42d98b60c312?w=800&auto=format&fit=crop',
    curriculumStandard: 'CAPS',
    modules: [
        { id: 'm_lo_1', title: 'Career Choices', description: 'Subject choice and future planning.', completedCount: 2, totalCount: 2, status: 'published', items: [], learningObjectives: [], imageUrl: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&auto=format&fit=crop' }
    ],
    announcements: [],
    enrollments: [{ studentId: 'u3', studentName: 'Lethabo M.', status: 'approved', date: '2024-01-15' }]
  }
];

// --- ACTIVITY LOGS FOR CHARTS ---
const LETHABO_LOGS: ActivityLog[] = [
    { id: 'log1', timestamp: Date.now() - 86400000 * 0.1, type: 'VIDEO', topicId: 'Trigonometry', details: 'Watched sine wave intro' },
    { id: 'log2', timestamp: Date.now() - 86400000 * 0.5, type: 'QUIZ', topicId: 'Trigonometry', score: 0.8, details: 'Scored 80% on special angles' },
    { id: 'log3', timestamp: Date.now() - 86400000 * 1, type: 'TUTOR', topicId: 'Euclidean Geometry', details: 'Asked Thandi about congruency' },
    { id: 'log4', timestamp: Date.now() - 86400000 * 2, type: 'LAB', topicId: 'Mechanics: Motion', details: 'Simulated projectile motion' },
    { id: 'log5', timestamp: Date.now() - 86400000 * 2.5, type: 'QUIZ', topicId: 'General Ledger', score: 0.95, details: 'Mastered balancing' },
    { id: 'log6', timestamp: Date.now() - 86400000 * 3, type: 'TUTOR', topicId: 'Delphi Programming', details: 'Code trace table practice' },
    { id: 'log7', timestamp: Date.now() - 86400000 * 4, type: 'VIDEO', topicId: 'Poetry Analysis', details: 'Reviewing figures of speech' },
];

export const MOCK_STUDENTS: Student[] = [
  // 1. Lethabo M. (The Star Student for Demo)
  { 
      id: 'u3', name: 'Lethabo M.', username: 'lethabo', role: UserRole.STUDENT, grade: '10', 
      engagementScore: 88, masteryScore: 76, 
      // Varied skills across 7 subjects for Heatmap visuals
      skills: { 
          'Trigonometry': MasteryLevel.YELLOW, 
          'Euclidean Geometry': MasteryLevel.GREEN, 
          'Algebra': MasteryLevel.GREEN,
          'Mechanics: Motion': MasteryLevel.YELLOW,
          'General Ledger': MasteryLevel.GREEN,
          'Delphi Programming': MasteryLevel.GREEN,
          'Poetry Analysis': MasteryLevel.YELLOW,
          'Taal en Struktuur': MasteryLevel.RED,
          'Career Choices': MasteryLevel.GREEN
      },
      objectiveProgress: { 'lo_trig_1': 'achieved', 'lo_trig_2': 'in_progress' },
      evidenceLedger: [],
      topicEngagement: {},
      assignments: [
          { id: 'a1', title: 'Trig Quiz', type: 'quiz', status: 'pending', dateAssigned: '2024-05-15', dueDate: '2024-05-20', courseId: 'c1' },
          { id: 'a2', title: 'Physics Practical', type: 'lab', status: 'completed', dateAssigned: '2024-05-10', dueDate: '2024-05-15', courseId: 'c2', score: 85 },
      ],
      memoryBank: [
          { id: 'mem1', date: '2024-05-12', type: 'misconception', topic: 'Trigonometry', summary: 'Confused sin and cos on adjacent/opposite sides.' }
      ],
      lastActive: Date.now(),
      dailyActivityLog: LETHABO_LOGS
  },
  // 2. Sipho N. (Struggling Student for Teacher Intervention Demo)
  { 
      id: 'u4', name: 'Sipho N.', username: 'sipho', role: UserRole.STUDENT, grade: '10', 
      engagementScore: 45, masteryScore: 32, 
      skills: { 'Trigonometry': MasteryLevel.RED, 'Euclidean Geometry': MasteryLevel.RED, 'Algebra': MasteryLevel.YELLOW },
      objectiveProgress: {},
      evidenceLedger: [],
      topicEngagement: {},
      assignments: [
          { id: 'a3', title: 'Remedial Math', type: 'quiz', status: 'overdue', dateAssigned: '2024-05-10', dueDate: '2024-05-14', courseId: 'c1' }
      ],
      lastActive: Date.now() - 86400000 * 3, // 3 days ago
      dailyActivityLog: []
  },
  // 3. Sarah J. (High Performer)
  { 
      id: 'u5', name: 'Sarah J.', username: 'sarah', role: UserRole.STUDENT, grade: '10', 
      engagementScore: 95, masteryScore: 91, 
      skills: { 'Trigonometry': MasteryLevel.GREEN, 'Euclidean Geometry': MasteryLevel.GREEN, 'Algebra': MasteryLevel.GREEN },
      objectiveProgress: {},
      evidenceLedger: [],
      topicEngagement: {},
      assignments: [],
      lastActive: Date.now(),
      dailyActivityLog: []
  },
  // 4. Thabo K. (Disengaged)
  {
      id: 'u6', name: 'Thabo K.', username: 'thabo', role: UserRole.STUDENT, grade: '10', 
      engagementScore: 12, masteryScore: 55,
      skills: { 'Trigonometry': MasteryLevel.NOT_STARTED, 'Algebra': MasteryLevel.YELLOW },
      objectiveProgress: {},
      evidenceLedger: [],
      topicEngagement: {},
      assignments: [],
      lastActive: Date.now() - 86400000 * 10, // 10 days ago
      dailyActivityLog: []
  },
  // 5. Jessica V. (Average)
  {
      id: 'u7', name: 'Jessica V.', username: 'jessica', role: UserRole.STUDENT, grade: '10', 
      engagementScore: 72, masteryScore: 65,
      skills: { 'Trigonometry': MasteryLevel.YELLOW, 'Algebra': MasteryLevel.GREEN },
      objectiveProgress: {},
      evidenceLedger: [],
      topicEngagement: {},
      assignments: [],
      lastActive: Date.now(),
      dailyActivityLog: []
  }
];

export const MOCK_CHAT_LOGS: Record<string, ChatMessage[]> = {
    'u3': [
        { id: 'm1', sender: 'user', text: 'I am struggling to understand how the sine graph shifts.', timestamp: Date.now() - 100000 },
        { id: 'm2', sender: 'ai', text: 'Lets look at the standard form y = a sin(x + p) + q. The "p" value controls the horizontal shift. If p is negative, it shifts right.', timestamp: Date.now() - 95000, reasoning: 'Explained phase shift concept directly.' },
        { id: 'm3', sender: 'user', text: 'Can you show me?', timestamp: Date.now() - 90000 }
    ]
};

export const MOCK_USERS: User[] = [
    { id: 'u1', username: 'admin', name: 'Admin User', role: UserRole.ADMIN, isApproved: true, grade: 'N/A', kezaCoins: 0, inventory: [], unlockedVoices: ['Kore'], activeVoice: 'Kore', language: 'EN', isSchoolLinked: false },
    { id: 'u2', username: 'principal', name: 'Principal Khumalo', role: UserRole.HEADMASTER, isApproved: true, grade: 'N/A', kezaCoins: 0, inventory: [], unlockedVoices: ['Kore'], activeVoice: 'Kore', language: 'EN', isSchoolLinked: false },
    // Teachers
    { id: 't1', username: 'dlamini', name: 'Mr. Dlamini', role: UserRole.TEACHER, grade: '10', subject: 'Mathematics', isApproved: true, kezaCoins: 0, inventory: [], unlockedVoices: ['Kore'], activeVoice: 'Kore', language: 'EN', isSchoolLinked: false },
    { id: 't2', username: 'naidoo', name: 'Ms. Naidoo', role: UserRole.TEACHER, grade: '10', subject: 'Physical Sciences', isApproved: true, kezaCoins: 0, inventory: [], unlockedVoices: ['Kore'], activeVoice: 'Kore', language: 'EN', isSchoolLinked: false },
    // Students (Linked from MOCK_STUDENTS above logic)
    ...MOCK_STUDENTS,
    // Parent
    { id: 'p1', username: 'parent', name: 'Mrs. Moloi', role: UserRole.PARENT, childrenIds: ['u3'], isApproved: true, isSchoolLinked: true, grade: 'N/A', kezaCoins: 0, inventory: [], unlockedVoices: ['Kore'], activeVoice: 'Kore', language: 'EN' },
];

export const MOCK_EVENTS: SchoolEvent[] = [
    { id: 'e1', title: 'Parent-Teacher Meeting', date: '2025-05-15', type: 'meeting', description: 'Term 2 feedback session.' },
    { id: 'e2', title: 'Math Olympiad Round 1', date: '2025-05-20', type: 'exam', description: 'Optional participation.' },
    { id: 'e3', title: 'Youth Day', date: '2025-06-16', type: 'holiday', description: 'Public Holiday.' },
    { id: 'e4', title: 'Winter School: Math', date: '2025-06-20', type: 'meeting', description: 'Extra lessons for Grade 12.' }
];

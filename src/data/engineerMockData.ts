import type {
  ActivityType,
  DailyLogSummary,
  EngineerBatch,
  EngineerProject,
  EngineerResponsibility,
  EngineerTask,
  TaskStatus,
  TimeEntry,
  TimesheetRow,
  TimesheetStatus,
} from '@/types/engineer';

export const TODAY = '2026-12-09';
export const EXP_DAY = 480; // 8h in minutes
export const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  BLOCKED: 'Blocked',
  IN_REVIEW: 'In review',
  DONE: 'Done',
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  TASK: 'Task work',
  MENTOR: 'Doubt clearing',
  EVAL: 'Evaluation',
  MEET: 'Meeting',
  INTERVIEW: 'Interview',
  LEARN: 'Learning',
  OTHER: 'Other',
  CLASS: 'Class',
  LEAVE: 'Leave or holiday',
};

export const TIMESHEET_STATUS_LABELS: Record<TimesheetStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Waiting for approval',
  APPROVED: 'Approved',
  RETURNED: 'Returned',
};

export const ENGINEER_WORKLOAD = {
  classesHours: 12,
  projectsHours: 16,
  responsibilitiesHours: 2,
  capacityHours: 40,
};

export const ENGINEER_PROFILE_META = {
  location: 'Chennai CoE Lab · Chennai',
  reportsTo: 'Test Module Lead',
  joined: '8 Jan 2024',
  skills: [
    { name: 'Java', level: 5 },
    { name: 'DSA', level: 4 },
    { name: 'Spring Boot', level: 4 },
    { name: 'Public speaking', level: 4 },
    { name: 'SQL', level: 3 },
  ],
};

export const INITIAL_TASKS: EngineerTask[] = [
  {
    id: 't1',
    key: 'LZ-102',
    title: 'Placement dashboard: student drill-down API',
    contextName: 'Placement Analytics Dashboard',
    assignedBy: 'Test Module Lead',
    status: 'IN_REVIEW',
    pri: 'High',
    due: '2026-12-10',
  },
  {
    id: 't2',
    key: 'LZ-103',
    title: 'Grade review test 2 for SRM-S3-OOP-B07',
    contextName: 'SRM-S3-OOP-B07',
    assignedBy: 'Test Eng Head',
    status: 'DONE',
    pri: 'Medium',
    due: '2026-12-02',
  },
  {
    id: 't3',
    key: 'LZ-105',
    title: 'FinServe: integration tests for onboarding flow',
    contextName: 'FinServe Onboarding API',
    assignedBy: 'Test Module Lead',
    status: 'BLOCKED',
    pri: 'High',
    due: '2026-12-05',
    note: 'Waiting for sandbox credentials from the client',
  },
  {
    id: 't4',
    key: 'LZ-128',
    title: 'Placement dashboard: paginate the student API',
    contextName: 'Placement Analytics Dashboard',
    assignedBy: 'Test Module Lead',
    status: 'TODO',
    pri: 'Low',
    due: '2026-12-16',
  },
  {
    id: 't5',
    key: 'LZ-129',
    title: 'Sem 3 OOP: inheritance quiz for B07',
    contextName: 'SRM-S3-OOP-B07',
    assignedBy: 'Test Eng Head',
    status: 'IN_PROGRESS',
    pri: 'Medium',
    due: '2026-12-11',
  },
];

export const ENGINEER_PROJECTS: EngineerProject[] = [
  {
    id: 'p1',
    name: 'Placement Analytics Dashboard',
    type: 'Internal',
    leadName: 'Test Module Lead',
    role: 'Backend developer',
    hoursPerWeek: 12,
    start: '1 Sep',
    end: '31 Jan 2027',
    status: 'Active',
    desc: 'Track scores, tier eligibility and college reports for placement teams.',
  },
  {
    id: 'p4',
    name: 'Bridgelabz LabOne',
    type: 'Internal',
    leadName: 'Test Product Owner',
    role: 'Frontend contributor',
    hoursPerWeek: 4,
    start: '1 Dec',
    end: '15 Mar 2027',
    status: 'Planning',
    desc: 'One place for engineer work, mentoring and assignments.',
  },
];

export const ENGINEER_BATCHES: EngineerBatch[] = [
  {
    id: 'b1',
    code: 'SRM-S2-PF-B03',
    college: 'SRMIST',
    track: 'Programming fundamentals (Java)',
    sem: 2,
    role: 'Primary',
    hoursPerWeek: 12,
    schedule: 'Mon, Wed · 10:00–12:00',
    students: 62,
    att: 91,
    avg: 3.8,
    risk: 4,
  },
  {
    id: 'b2',
    code: 'SRM-S3-OOP-B07',
    college: 'SRMIST',
    track: 'Object-oriented programming',
    sem: 3,
    role: 'Co-mentor',
    hoursPerWeek: 6,
    schedule: 'Tue, Thu · 14:00–16:00',
    students: 58,
    att: 87,
    avg: 3.4,
    risk: 7,
  },
];

export const INITIAL_RESPONSIBILITIES: EngineerResponsibility[] = [
  {
    id: 'r5',
    title: 'Review test question bank owner',
    category: 'Mentoring',
    hoursPerWeek: 2,
    from: '1 Sep',
    assignedBy: 'Test Eng Head',
    desc: 'Keeps Sem 2 and Sem 3 review tests current.',
    ack: true,
    status: 'Active',
  },
  {
    id: 'r6',
    title: 'Interview panel: backend',
    category: 'Hiring',
    hoursPerWeek: 2,
    from: '1 Dec',
    assignedBy: 'Test Eng Head',
    desc: 'One technical interview a week from December.',
    ack: false,
    status: 'Active',
  },
];

export const INITIAL_TODAY_ENTRIES: TimeEntry[] = [
  {
    id: 'e1',
    date: TODAY,
    type: 'CLASS',
    refName: 'SRM-S2-PF-B03',
    min: 120,
    note: 'Programming fundamentals (Java) class',
    auto: true,
  },
  {
    id: 'e2',
    date: TODAY,
    type: 'TASK',
    refName: 'Placement Analytics Dashboard',
    min: 120,
    note: 'Addressed review comments on the drill-down API',
  },
  {
    id: 'e3',
    date: TODAY,
    type: 'MEET',
    refName: '',
    min: 30,
    note: 'Team stand-up and planning',
  },
];

export const RECENT_DAILY_LOGS: DailyLogSummary[] = [
  {
    date: 'Tue 8 Dec',
    status: 'Submitted',
    at: '18:20',
    minutes: 480,
    summary:
      'Took 1 class (SRM-S3-OOP-B07); spent 3.5 h on Placement Analytics Dashboard; 1 h on evaluations; 0.5 h in meetings. 8 h logged.',
  },
  {
    date: 'Mon 7 Dec',
    status: 'Submitted',
    at: '17:55',
    minutes: 480,
    summary:
      'Took 1 class (SRM-S2-PF-B03); spent 4 h on Placement Analytics Dashboard; 1.5 h on doubt-clearing; 0.5 h in meetings. 8 h logged.',
  },
  {
    date: 'Sat 5 Dec',
    status: 'Auto-written',
    at: '20:00',
    minutes: 450,
    summary: 'Spent 5 h on task work; 2 h on learning; 0.5 h in meetings. 7.5 h logged.',
  },
];

export const UPCOMING_CLASSES = [
  { day: 'Wed 9 Dec', time: '10:00–12:00', code: 'SRM-S2-PF-B03', track: 'Programming fundamentals (Java)', students: 62, role: 'Primary' },
  { day: 'Thu 10 Dec', time: '14:00–16:00', code: 'SRM-S3-OOP-B07', track: 'Object-oriented programming', students: 58, role: 'Co-mentor' },
  { day: 'Mon 14 Dec', time: '10:00–12:00', code: 'SRM-S2-PF-B03', track: 'Programming fundamentals (Java)', students: 62, role: 'Primary' },
];

export const TIMESHEET_WEEKS = [
  { key: '2026-12-07', label: 'This week', status: 'DRAFT' as TimesheetStatus },
  { key: '2026-11-30', label: 'Week of 30 Nov', status: 'SUBMITTED' as TimesheetStatus },
  { key: '2026-11-23', label: 'Week of 23 Nov', status: 'APPROVED' as TimesheetStatus },
];

export const TIMESHEET_DAYS = ['Mon 7', 'Tue 8', 'Wed 9', 'Thu 10', 'Fri 11', 'Sat 12'];

export const INITIAL_TIMESHEET_ROWS: TimesheetRow[] = [
  {
    key: 'b1',
    label: 'SRM-S2-PF-B03',
    subtitle: 'Batch',
    cells: [180, 0, 120, 0, 0, 0],
    planHours: 12,
  },
  {
    key: 'p1',
    label: 'Placement Analytics Dashboard',
    subtitle: 'Project',
    cells: [240, 210, 120, 0, 0, 0],
    planHours: 12,
  },
  {
    key: 'GEN',
    label: 'General work',
    subtitle: 'Not linked to a batch or project',
    cells: [30, 90, 0, 0, 0, 0],
    planHours: null,
  },
  {
    key: 'MEET',
    label: 'Meeting',
    subtitle: 'Not linked to a batch or project',
    cells: [30, 30, 30, 0, 0, 0],
    planHours: null,
  },
  {
    key: 'LEAVE',
    label: 'Leave or holiday',
    subtitle: 'Counts toward 8 h a day',
    cells: [0, 0, 0, 0, 0, 0],
    planHours: null,
  },
];

export const hrs = (minutes: number): string => `${+(minutes / 60).toFixed(1)} h`;
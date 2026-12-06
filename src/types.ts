export type DayOfWeek = 1 | 2 | 3 | 4 | 5; // 1 = Mon ... 5 = Fri
export type PeriodNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export interface SlotCoord {
  day: DayOfWeek;
  period: PeriodNumber;
}

export interface Institution {
  id: string;
  name: string;
  departmentHeadName: string;
  curriculumHeadName: string;
  deputyDirectorName: string;
  directorName: string;
}

export interface Semester {
  id: string;
  term: number; // 1, 2, 3
  academicYear: string; // e.g. "2569"
  isActive: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  type: 'theory' | 'lab' | 'enterprise' | 'other';
  capacity: number;
}

export interface Teacher {
  id: string;
  code: string;
  name: string;
  degree: string;
  position: string;
  departmentId: string;
  unavailableSlots: SlotCoord[]; // Soft constraint: periods teacher prefers not to teach
  homeRoomSlot: SlotCoord | null; // Soft constraint: 1 period for Home Room
  homeRoomGroupId?: string;
}

export interface StudentGroup {
  id: string;
  code: string;
  name: string;
  shortName: string;
  level: 'ปวช.' | 'ปวส.';
  studentCount: number;
  departmentId: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  theoryHours: number; // ท.
  practiceHours: number; // ป.
  credits: number; // น.
  totalHours: number; // ชม.
}

export interface CourseAssignment {
  id: string;
  semesterId: string;
  subjectId: string;
  teacherId: string;
  groupIds: string[]; // 1 group (เรียนแยก) or multiple groups (เรียนรวม)
  roomId: string; // '' means auto-assign any available room
  isCombined: boolean;
}

export type ScheduleSlotType = 'class' | 'activity' | 'homeroom';

export interface ScheduleSlot {
  id: string;
  semesterId: string;
  day: DayOfWeek;
  period: PeriodNumber;
  type: ScheduleSlotType;
  assignmentId?: string;
  subjectId?: string;
  teacherId: string;
  groupIds: string[];
  roomId?: string;
  label?: string;
}

export interface ScheduleReport {
  success: boolean;
  placedCount: number;
  totalRequiredPeriods: number;
  hardViolations: string[];
  softViolations: string[];
  unplacedAssignments: { assignmentId: string; subjectName: string; remainingHours: number }[];
  teacherLoads: {
    teacherId: string;
    teacherName: string;
    teachingHours: number;
    activityHours: number;
    homeRoomHours: number;
    totalHours: number;
    withinRange: boolean;
  }[];
}

export interface AppData {
  institution: Institution;
  semesters: Semester[];
  departments: Department[];
  rooms: Room[];
  teachers: Teacher[];
  studentGroups: StudentGroup[];
  subjects: Subject[];
  assignments: CourseAssignment[];
  scheduleSlots: ScheduleSlot[];
}

export const DAYS: { day: DayOfWeek; label: string; short: string }[] = [
  { day: 1, label: 'วันจันทร์', short: 'จ.' },
  { day: 2, label: 'วันอังคาร', short: 'อ.' },
  { day: 3, label: 'วันพุธ', short: 'พ.' },
  { day: 4, label: 'วันพฤหัสบดี', short: 'พฤ.' },
  { day: 5, label: 'วันศุกร์', short: 'ศ.' },
];

export const PERIODS: { period: PeriodNumber; time: string }[] = [
  { period: 1, time: '08:30-09:30' },
  { period: 2, time: '09:30-10:30' },
  { period: 3, time: '10:30-11:30' },
  { period: 4, time: '11:30-12:30' },
  { period: 5, time: '12:30-13:30' },
  { period: 6, time: '13:30-14:30' },
  { period: 7, time: '14:30-15:30' },
  { period: 8, time: '15:30-16:30' },
  { period: 9, time: '16:30-17:30' },
  { period: 10, time: '17:30-18:30' },
  { period: 11, time: '18:30-19:30' },
];

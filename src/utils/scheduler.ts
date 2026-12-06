import {
  AppData,
  CourseAssignment,
  DayOfWeek,
  PeriodNumber,
  ScheduleReport,
  ScheduleSlot,
  Teacher,
} from '../types';

const ALL_DAYS: DayOfWeek[] = [1, 2, 3, 4, 5];
const ALL_PERIODS: PeriodNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function isActivitySlot(day: DayOfWeek, period: PeriodNumber): boolean {
  return day === 3 && (period === 8 || period === 9);
}

function getBlockSplits(hours: number): number[][] {
  if (hours <= 0) return [];
  if (hours === 1) return [[1]];
  if (hours === 2) return [[2], [1, 1]];
  if (hours === 3) return [[3], [2, 1], [1, 1, 1]];
  if (hours === 4) return [[4], [2, 2], [3, 1], [2, 1, 1]];
  if (hours === 5) return [[3, 2], [5], [2, 2, 1], [3, 1, 1]];
  // For > 5 hours, split into chunks of 3 and 2
  const chunks: number[] = [];
  let rem = hours;
  while (rem > 0) {
    if (rem >= 3) {
      chunks.push(3);
      rem -= 3;
    } else {
      chunks.push(rem);
      rem = 0;
    }
  }
  return [chunks, Array(hours).fill(1)];
}

export function generateSchedule(data: AppData, semesterId: string): {
  slots: ScheduleSlot[];
  report: ScheduleReport;
} {
  const teachers = data.teachers;
  const subjectsMap = new Map(data.subjects.map((s) => [s.id, s]));
  const teachersMap = new Map(teachers.map((t) => [t.id, t]));
  const rooms = data.rooms;

  const semesterAssignments = data.assignments.filter((a) => a.semesterId === semesterId);

  // Occupancy maps: key = `${day}-${period}`
  const teacherBusy = new Map<string, Set<string>>();
  const groupBusy = new Map<string, Set<string>>();
  const roomBusy = new Map<string, Set<string>>();

  const slotKey = (d: DayOfWeek, p: PeriodNumber) => `${d}-${p}`;
  const isTeacherBusy = (tId: string, d: DayOfWeek, p: PeriodNumber) =>
    teacherBusy.get(slotKey(d, p))?.has(tId) ?? false;
  const isGroupBusy = (gId: string, d: DayOfWeek, p: PeriodNumber) =>
    groupBusy.get(slotKey(d, p))?.has(gId) ?? false;
  const isRoomBusy = (rId: string, d: DayOfWeek, p: PeriodNumber) =>
    roomBusy.get(slotKey(d, p))?.has(rId) ?? false;

  const markBusy = (d: DayOfWeek, p: PeriodNumber, tId: string, gIds: string[], rId?: string) => {
    const k = slotKey(d, p);
    if (!teacherBusy.has(k)) teacherBusy.set(k, new Set());
    teacherBusy.get(k)!.add(tId);
    if (!groupBusy.has(k)) groupBusy.set(k, new Set());
    gIds.forEach((g) => groupBusy.get(k)!.add(g));
    if (rId) {
      if (!roomBusy.has(k)) roomBusy.set(k, new Set());
      roomBusy.get(k)!.add(rId);
    }
  };

  // Check if placing a group at (d, p) violates the break constraint (must keep at least 1 free in {4, 5})
  const wouldViolateBreak = (gIds: string[], d: DayOfWeek, p: PeriodNumber): boolean => {
    if (p !== 4 && p !== 5) return false;
    const otherP: PeriodNumber = p === 4 ? 5 : 4;
    return gIds.some((gId) => isGroupBusy(gId, d, otherP));
  };

  const slots: ScheduleSlot[] = [];
  const hardViolations: string[] = [];
  const softViolations: string[] = [];

  // 1. Lock Wednesday periods 8-9 for Activity (Hard Constraint #6)
  for (const p of [8, 9] as PeriodNumber[]) {
    for (const teacher of teachers) {
      markBusy(3, p, teacher.id, []);
      slots.push({
        id: `act-t-${teacher.id}-3-${p}`,
        semesterId,
        day: 3,
        period: p,
        type: 'activity',
        teacherId: teacher.id,
        groupIds: [],
        label: 'คาบกิจกรรม (สงวนเวลา)',
      });
    }
    for (const grp of data.studentGroups) {
      markBusy(3, p, '__activity__', [grp.id]);
    }
  }

  // Sort assignments by difficulty (MRV: combined groups first, then more hours, then teachers with more unavailable slots)
  const sortedAssignments = [...semesterAssignments].sort((a, b) => {
    const subA = subjectsMap.get(a.subjectId);
    const subB = subjectsMap.get(b.subjectId);
    const scoreA = (a.groupIds.length > 1 ? 20 : 0) + (subA?.totalHours ?? 0) * 2 + (teachersMap.get(a.teacherId)?.unavailableSlots.length ?? 0);
    const scoreB = (b.groupIds.length > 1 ? 20 : 0) + (subB?.totalHours ?? 0) * 2 + (teachersMap.get(b.teacherId)?.unavailableSlots.length ?? 0);
    return scoreB - scoreA;
  });

  // Track which days each assignment already uses to encourage spreading across days
  const unplacedAssignments: { assignmentId: string; subjectName: string; remainingHours: number }[] = [];
  let totalRequiredPeriods = 0;
  let placedCount = 0;

  const isTeacherUnavailable = (teacher: Teacher | undefined, d: DayOfWeek, p: PeriodNumber) =>
    teacher?.unavailableSlots.some((u) => u.day === d && u.period === p) ?? false;

  const findAvailableRoom = (preferredRoomId: string, d: DayOfWeek, startP: PeriodNumber, len: number): string | null => {
    if (preferredRoomId) {
      for (let i = 0; i < len; i++) {
        if (isRoomBusy(preferredRoomId, d, (startP + i) as PeriodNumber)) return null;
      }
      return preferredRoomId;
    }
    for (const r of rooms) {
      let ok = true;
      for (let i = 0; i < len; i++) {
        if (isRoomBusy(r.id, d, (startP + i) as PeriodNumber)) {
          ok = false;
          break;
        }
      }
      if (ok) return r.id;
    }
    return null;
  };

  // 2. Place each assignment
  for (const asg of sortedAssignments) {
    const sub = subjectsMap.get(asg.subjectId);
    const teacher = teachersMap.get(asg.teacherId);
    if (!sub || !teacher) continue;

    const hoursNeeded = sub.totalHours;
    totalRequiredPeriods += hoursNeeded;

    const splitOptions = getBlockSplits(hoursNeeded);
    let placedThisAssignment = false;

    for (const split of splitOptions) {
      // Try placing all chunks of this split
      const candidatePlacements: { day: DayOfWeek; startP: PeriodNumber; len: number; roomId: string; softPenalty: number }[] = [];
      const usedDays = new Set<DayOfWeek>();
      let allChunksOk = true;

      // Temporarily track local busy for this assignment's multi-chunk placement
      const tempBusy = new Set<string>();

      for (const chunkLen of split) {
        let bestCandidate: { day: DayOfWeek; startP: PeriodNumber; roomId: string; score: number; softPenalty: number } | null = null;

        for (const d of ALL_DAYS) {
          for (const startP of ALL_PERIODS) {
            if (startP + chunkLen - 1 > 11) continue;

            let hardOk = true;
            let softPenalty = 0;

            for (let i = 0; i < chunkLen; i++) {
              const p = (startP + i) as PeriodNumber;
              if (isActivitySlot(d, p) || tempBusy.has(`${d}-${p}`)) {
                hardOk = false;
                break;
              }
              if (isTeacherBusy(asg.teacherId, d, p)) {
                hardOk = false;
                break;
              }
              if (asg.groupIds.some((g) => isGroupBusy(g, d, p))) {
                hardOk = false;
                break;
              }
              if (wouldViolateBreak(asg.groupIds, d, p)) {
                hardOk = false;
                break;
              }
              if (isTeacherUnavailable(teacher, d, p)) {
                softPenalty += 100;
              }
              if (teacher.homeRoomSlot && teacher.homeRoomSlot.day === d && teacher.homeRoomSlot.period === p) {
                softPenalty += 50;
              }
            }

            if (!hardOk) continue;

            // Also ensure a single chunk doesn't occupy both period 4 and 5
            if (startP <= 4 && startP + chunkLen - 1 >= 5) {
              continue;
            }

            const chosenRoom = findAvailableRoom(asg.roomId, d, startP, chunkLen);
            if (!chosenRoom) continue;

            // Prefer spreading chunks across different days, and earlier periods (1-9) over late evening (10-11)
            const dayPenalty = usedDays.has(d) ? 15 : 0;
            const latePenalty = startP >= 9 ? (startP - 8) * 3 : 0;
            const score = softPenalty + dayPenalty + latePenalty;

            if (!bestCandidate || score < bestCandidate.score) {
              bestCandidate = { day: d, startP, roomId: chosenRoom, score, softPenalty };
            }
          }
        }

        if (!bestCandidate) {
          allChunksOk = false;
          break;
        }

        usedDays.add(bestCandidate.day);
        for (let i = 0; i < chunkLen; i++) {
          tempBusy.add(`${bestCandidate.day}-${bestCandidate.startP + i}`);
        }
        candidatePlacements.push({
          day: bestCandidate.day,
          startP: bestCandidate.startP,
          len: chunkLen,
          roomId: bestCandidate.roomId,
          softPenalty: bestCandidate.softPenalty,
        });
      }

      if (allChunksOk) {
        for (const pl of candidatePlacements) {
          for (let i = 0; i < pl.len; i++) {
            const p = (pl.startP + i) as PeriodNumber;
            markBusy(pl.day, p, asg.teacherId, asg.groupIds, pl.roomId);
            if (isTeacherUnavailable(teacher, pl.day, p)) {
              softViolations.push(`ครู ${teacher.name} ถูกจัดสอนวิชา ${sub.name} ในช่วงเวลาที่ไม่สะดวก (วัน${['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์'][pl.day]} คาบ ${p})`);
            }
            slots.push({
              id: `cls-${asg.id}-${pl.day}-${p}`,
              semesterId,
              day: pl.day,
              period: p,
              type: 'class',
              assignmentId: asg.id,
              subjectId: asg.subjectId,
              teacherId: asg.teacherId,
              groupIds: asg.groupIds,
              roomId: pl.roomId,
            });
            placedCount++;
          }
        }
        placedThisAssignment = true;
        break;
      }
    }

    if (!placedThisAssignment) {
      unplacedAssignments.push({
        assignmentId: asg.id,
        subjectName: sub.name,
        remainingHours: hoursNeeded,
      });
      hardViolations.push(`ไม่สามารถจัดคาบสอนวิชา "${sub.name}" (${teacher.name}) ได้ครบ ${hoursNeeded} คาบ`);
    }
  }

  // 3. Place Soft Constraint #2: Teacher Home Room (1 period)
  for (const teacher of teachers) {
    if (!teacher.homeRoomSlot) continue;
    const { day, period } = teacher.homeRoomSlot;
    const gIds = teacher.homeRoomGroupId ? [teacher.homeRoomGroupId] : [];
    const canPlaceExact =
      !isActivitySlot(day, period) &&
      !isTeacherBusy(teacher.id, day, period) &&
      !gIds.some((g) => isGroupBusy(g, day, period)) &&
      !wouldViolateBreak(gIds, day, period);

    if (canPlaceExact) {
      markBusy(day, period, teacher.id, gIds);
      slots.push({
        id: `hr-${teacher.id}-${day}-${period}`,
        semesterId,
        day,
        period,
        type: 'homeroom',
        teacherId: teacher.id,
        groupIds: gIds,
        label: 'Home Room',
      });
    } else {
      softViolations.push(`ไม่สามารถจัดคาบ Home Room ให้ ${teacher.name} ในเวลาที่กำหนดได้ (วัน${['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์'][day]} คาบ ${period} ไม่ว่างหรือติดเงื่อนไข)`);
    }
  }

  // 4. Evaluate Hard Constraint #5: Teacher weekly load 18 - 50 periods
  const teacherLoads = teachers.map((t) => {
    const tSlots = slots.filter((s) => s.teacherId === t.id);
    const teachingHours = tSlots.filter((s) => s.type === 'class').length;
    const activityHours = tSlots.filter((s) => s.type === 'activity').length;
    const homeRoomHours = tSlots.filter((s) => s.type === 'homeroom').length;
    const totalHours = teachingHours + activityHours + homeRoomHours;
    const withinRange = totalHours >= 18 && totalHours <= 50;
    if (!withinRange) {
      hardViolations.push(`ภาระงานรวมของ ${t.name} อยู่ที่ ${totalHours} คาบ/สัปดาห์ (เกณฑ์บังคับคือ 18–50 คาบ)`);
    }
    return {
      teacherId: t.id,
      teacherName: t.name,
      teachingHours,
      activityHours,
      homeRoomHours,
      totalHours,
      withinRange,
    };
  });

  return {
    slots,
    report: {
      success: unplacedAssignments.length === 0 && hardViolations.length === 0,
      placedCount,
      totalRequiredPeriods,
      hardViolations,
      softViolations,
      unplacedAssignments,
      teacherLoads,
    },
  };
}

export function validateSlotMove(
  allSlots: ScheduleSlot[],
  movingSlot: ScheduleSlot,
  targetDay: DayOfWeek,
  targetPeriod: PeriodNumber
): string | null {
  if (isActivitySlot(targetDay, targetPeriod)) {
    return 'วันพุธ คาบ 8–9 สงวนไว้สำหรับคาบกิจกรรม (Hard Constraint)';
  }
  const otherSlots = allSlots.filter((s) => s.id !== movingSlot.id);
  const sameTime = otherSlots.filter((s) => s.day === targetDay && s.period === targetPeriod);

  if (sameTime.some((s) => s.teacherId === movingSlot.teacherId)) {
    return 'ครูผู้สอนมีคาบสอนอื่นในเวลานี้แล้ว';
  }
  for (const gId of movingSlot.groupIds) {
    if (sameTime.some((s) => s.groupIds.includes(gId))) {
      return 'กลุ่มเรียนมีคาบเรียนอื่นในเวลานี้แล้ว';
    }
    if (targetPeriod === 4 || targetPeriod === 5) {
      const otherP: PeriodNumber = targetPeriod === 4 ? 5 : 4;
      const busyOther = otherSlots.some(
        (s) => s.day === targetDay && s.period === otherP && s.groupIds.includes(gId)
      );
      if (busyOther) {
        return 'กลุ่มเรียนต้องได้พักอย่างน้อย 1 คาบ ในคาบที่ 4 หรือ 5 (Hard Constraint)';
      }
    }
  }
  if (movingSlot.roomId && sameTime.some((s) => s.roomId === movingSlot.roomId)) {
    return 'ห้องเรียนถูกใช้งานในเวลานี้แล้ว';
  }
  return null;
}

export function checkTeacherLoad(
  assignments: CourseAssignment[],
  subjects: AppData['subjects'],
  teacherId: string,
  hasHomeRoom: boolean
): number {
  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const teaching = assignments
    .filter((a) => a.teacherId === teacherId)
    .reduce((sum, a) => sum + (subMap.get(a.subjectId)?.totalHours ?? 0), 0);
  // 2 activity periods (Wed 8-9) + optional 1 homeroom
  return teaching + 2 + (hasHomeRoom ? 1 : 0);
}

import React, { useMemo, useState } from 'react';
import {
  AppData,
  DAYS,
  DayOfWeek,
  PERIODS,
  PeriodNumber,
  ScheduleReport,
} from '../types';
import { generateSchedule, validateSlotMove } from '../utils/scheduler';
import {
  Sparkles,
  Printer,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Info,
  GripVertical,
} from 'lucide-react';

interface TimetablePageProps {
  data: AppData;
  activeSemesterId: string;
  onUpdate: (newData: AppData) => void;
}

type ViewMode = 'teacher' | 'group' | 'room';

export const TimetablePage: React.FC<TimetablePageProps> = ({
  data,
  activeSemesterId,
  onUpdate,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('teacher');
  const [selectedId, setSelectedId] = useState<string>(data.teachers[0]?.id || '');
  const [report, setReport] = useState<ScheduleReport | null>(null);
  const [draggedSlotId, setDraggedSlotId] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  const activeSemester = data.semesters.find((s) => s.id === activeSemesterId);
  const semesterSlots = useMemo(
    () => data.scheduleSlots.filter((s) => s.semesterId === activeSemesterId),
    [data.scheduleSlots, activeSemesterId]
  );

  const subjectsMap = useMemo(() => new Map(data.subjects.map((s) => [s.id, s])), [data.subjects]);
  const teachersMap = useMemo(() => new Map(data.teachers.map((t) => [t.id, t])), [data.teachers]);
  const groupsMap = useMemo(() => new Map(data.studentGroups.map((g) => [g.id, g])), [data.studentGroups]);
  const roomsMap = useMemo(() => new Map(data.rooms.map((r) => [r.id, r])), [data.rooms]);

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'teacher') setSelectedId(data.teachers[0]?.id || '');
    if (mode === 'group') setSelectedId(data.studentGroups[0]?.id || '');
    if (mode === 'room') setSelectedId(data.rooms[0]?.id || '');
  };

  const handleGenerate = () => {
    setMoveError(null);
    const { slots, report: newReport } = generateSchedule(data, activeSemesterId);
    const otherSemSlots = data.scheduleSlots.filter((s) => s.semesterId !== activeSemesterId);
    onUpdate({ ...data, scheduleSlots: [...otherSemSlots, ...slots] });
    setReport(newReport);
  };

  const handleClear = () => {
    setMoveError(null);
    setReport(null);
    onUpdate({
      ...data,
      scheduleSlots: data.scheduleSlots.filter((s) => s.semesterId !== activeSemesterId),
    });
  };

  // Slots visible for the currently selected entity
  const visibleSlots = useMemo(() => {
    return semesterSlots.filter((s) => {
      if (viewMode === 'teacher') return s.teacherId === selectedId;
      if (viewMode === 'group') {
        if (s.type === 'activity') return true;
        return s.groupIds.includes(selectedId);
      }
      if (viewMode === 'room') return s.roomId === selectedId;
      return false;
    });
  }, [semesterSlots, viewMode, selectedId]);

  // Summary of subjects for the print header (when viewing a teacher or group)
  const summarySubjects = useMemo(() => {
    const map = new Map<string, { code: string; name: string; th: number; pr: number; cr: number; hours: number }>();
    for (const s of visibleSlots) {
      if (s.type === 'class' && s.subjectId) {
        const sub = subjectsMap.get(s.subjectId);
        if (!sub) continue;
        const prev = map.get(sub.id);
        if (prev) {
          prev.hours += 1;
        } else {
          map.set(sub.id, {
            code: sub.code,
            name: sub.name,
            th: sub.theoryHours,
            pr: sub.practiceHours,
            cr: sub.credits,
            hours: 1,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [visibleSlots, subjectsMap]);

  const handleDropOnCell = (targetDay: DayOfWeek, targetPeriod: PeriodNumber) => {
    if (!draggedSlotId) return;
    const movingSlot = semesterSlots.find((s) => s.id === draggedSlotId);
    setDraggedSlotId(null);
    if (!movingSlot || movingSlot.type === 'activity') return;
    if (movingSlot.day === targetDay && movingSlot.period === targetPeriod) return;

    const error = validateSlotMove(semesterSlots, movingSlot, targetDay, targetPeriod);
    if (error) {
      setMoveError(error);
      return;
    }

    setMoveError(null);
    const updated = data.scheduleSlots.map((s) =>
      s.id === movingSlot.id ? { ...s, day: targetDay, period: targetPeriod } : s
    );
    onUpdate({ ...data, scheduleSlots: updated });
  };

  const selectedTeacher = viewMode === 'teacher' ? teachersMap.get(selectedId) : undefined;
  const selectedGroup = viewMode === 'group' ? groupsMap.get(selectedId) : undefined;
  const selectedRoom = viewMode === 'room' ? roomsMap.get(selectedId) : undefined;

  return (
    <div className="space-y-5">
      {/* Top Controls (Hidden when printing) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">จัดตารางสอนและแสดงผล</h2>
            <p className="text-sm text-slate-600">
              จันทร์–ศุกร์ คาบ 1–11 (08:30–19:30 น.) • พักคาบ 4/5 • กิจกรรมพุธ 8–9 • ลากวางเพื่อปรับแก้ได้
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              <Sparkles className="h-4 w-4" />
              จัดตารางอัตโนมัติ
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              พิมพ์ / PDF
            </button>
            <button
              onClick={handleClear}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              ล้างตาราง
            </button>
          </div>
        </div>

        {/* Report Banner */}
        {report && (
          <div
            className={`rounded-xl border p-4 text-sm ${
              report.success
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {report.success ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              )}
              จัดคาบสอนสำเร็จ {report.placedCount} / {report.totalRequiredPeriods} คาบ
            </div>
            {report.hardViolations.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-6 text-xs text-rose-800">
                {report.hardViolations.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            )}
            {report.softViolations.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-6 text-xs text-amber-800">
                {report.softViolations.map((v, i) => (
                  <li key={i}>[Soft Constraint] {v}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {moveError && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>ไม่สามารถย้ายคาบได้: {moveError}</span>
          </div>
        )}

        {/* View Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex gap-1.5">
            {(
              [
                { id: 'teacher', label: 'ตารางสอนรายครู' },
                { id: 'group', label: 'ตารางเรียนรายกลุ่ม' },
                { id: 'room', label: 'ตารางการใช้ห้อง' },
              ] as { id: ViewMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => handleViewModeChange(m.id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  viewMode === m.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">เลือกดู:</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
            >
              {viewMode === 'teacher' &&
                data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              {viewMode === 'group' &&
                data.studentGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.shortName} - {g.name}
                  </option>
                ))}
              {viewMode === 'room' &&
                data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} - {r.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Printable Official Timetable Sheet */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:border-0 print:p-0 print:shadow-none">
        {/* Official Header */}
        <div className="mb-4 grid gap-4 border-b border-slate-200 pb-3 md:grid-cols-12">
          <div className="space-y-0.5 text-xs md:col-span-5">
            <div className="text-base font-bold text-slate-900">{data.institution.name}</div>
            <div className="font-semibold text-slate-700">
              ภาคเรียนที่ {activeSemester?.term ?? '-'}/{activeSemester?.academicYear ?? '-'}
            </div>
            {selectedTeacher && (
              <>
                <div>ผู้สอน: <span className="font-semibold">{selectedTeacher.name}</span></div>
                <div>วุฒิการศึกษา: {selectedTeacher.degree || '-'}</div>
                <div>หน้าที่พิเศษ: {selectedTeacher.position || '-'}</div>
              </>
            )}
            {selectedGroup && (
              <>
                <div>กลุ่มเรียน: <span className="font-semibold">{selectedGroup.shortName} ({selectedGroup.name})</span></div>
                <div>ระดับชั้น: {selectedGroup.level}</div>
              </>
            )}
            {selectedRoom && (
              <>
                <div>ห้องเรียน: <span className="font-semibold">{selectedRoom.code} - {selectedRoom.name}</span></div>
                <div>ประเภท: {selectedRoom.type}</div>
              </>
            )}
          </div>

          {/* Subject Summary Table */}
          <div className="md:col-span-7">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1 text-left">รหัสวิชา</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">ชื่อรายวิชา</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">ท.</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">ป.</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">น.</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">ช.</th>
                </tr>
              </thead>
              <tbody>
                {summarySubjects.map((s, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-300 px-2 py-0.5 font-mono">{s.code}</td>
                    <td className="border border-slate-300 px-2 py-0.5">{s.name}</td>
                    <td className="border border-slate-300 px-1.5 py-0.5 text-center">{s.th}</td>
                    <td className="border border-slate-300 px-1.5 py-0.5 text-center">{s.pr}</td>
                    <td className="border border-slate-300 px-1.5 py-0.5 text-center">{s.cr}</td>
                    <td className="border border-slate-300 px-1.5 py-0.5 text-center font-semibold">{s.hours}</td>
                  </tr>
                ))}
                {summarySubjects.length === 0 && (
                  <tr>
                    <td colSpan={6} className="border border-slate-300 px-2 py-2 text-center text-slate-400">
                      ยังไม่มีรายวิชาในตาราง (กดปุ่ม "จัดตารางอัตโนมัติ" ด้านบน)
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5x11 Timetable Grid */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="w-20 border border-slate-300 p-2 text-center">วัน / คาบ</th>
                {PERIODS.map((p) => (
                  <th key={p.period} className="border border-slate-300 p-1.5 text-center">
                    <div className="font-bold">คาบ {p.period}</div>
                    <div className="text-[10px] font-normal text-slate-500">{p.time}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((d) => (
                <tr key={d.day}>
                  <td className="border border-slate-300 bg-slate-50 p-2 text-center font-semibold text-slate-800">
                    {d.label}
                  </td>
                  {PERIODS.map((p) => {
                    const isActivity = d.day === 3 && (p.period === 8 || p.period === 9);
                    const cellSlots = visibleSlots.filter(
                      (s) => s.day === d.day && s.period === p.period
                    );
                    const mainSlot = cellSlots[0];

                    // Check if group is resting in period 4 or 5
                    const isBreakCell =
                      viewMode === 'group' &&
                      (p.period === 4 || p.period === 5) &&
                      !mainSlot &&
                      !isActivity;

                    return (
                      <td
                        key={p.period}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnCell(d.day, p.period)}
                        className={`h-20 w-[8.2%] border border-slate-300 p-1 align-top transition ${
                          isActivity
                            ? 'bg-amber-50'
                            : isBreakCell
                            ? 'bg-emerald-50/40'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        {isActivity ? (
                          <div className="flex h-full flex-col items-center justify-center rounded bg-amber-100/80 p-1 text-center text-[11px] font-semibold text-amber-900">
                            คาบกิจกรรม
                          </div>
                        ) : mainSlot ? (
                          <div
                            draggable={mainSlot.type !== 'activity'}
                            onDragStart={() => setDraggedSlotId(mainSlot.id)}
                            className={`group relative flex h-full cursor-grab flex-col justify-between rounded p-1.5 text-[11px] leading-tight shadow-xs active:cursor-grabbing ${
                              mainSlot.type === 'homeroom'
                                ? 'border border-violet-300 bg-violet-50 text-violet-900'
                                : 'border border-indigo-200 bg-indigo-50 text-indigo-950'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-0.5">
                              <span className="font-mono text-[10px] font-bold">
                                {mainSlot.type === 'homeroom'
                                  ? 'Home Room'
                                  : subjectsMap.get(mainSlot.subjectId || '')?.code}
                              </span>
                              <GripVertical className="no-print h-3 w-3 shrink-0 opacity-30 group-hover:opacity-100" />
                            </div>
                            <div className="line-clamp-2 font-medium">
                              {mainSlot.type === 'homeroom'
                                ? 'กิจกรรมโฮมรูม'
                                : subjectsMap.get(mainSlot.subjectId || '')?.name}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-600">
                              <span>
                                {mainSlot.groupIds
                                  .map((gId) => groupsMap.get(gId)?.shortName)
                                  .filter(Boolean)
                                  .join(', ')}
                              </span>
                              {mainSlot.roomId && (
                                <span className="rounded bg-white/80 px-1 font-mono text-[9px]">
                                  {roomsMap.get(mainSlot.roomId)?.code}
                                </span>
                              )}
                            </div>
                          </div>
                        ) : isBreakCell ? (
                          <div className="flex h-full items-center justify-center text-[11px] text-emerald-700/70">
                            พัก
                          </div>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="no-print mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Info className="h-3.5 w-3.5" />
          เคล็ดลับ: สามารถคลิกลากกล่องรายวิชาไปวางในช่องเวลาอื่นได้ ระบบจะตรวจสอบเงื่อนไขบังคับ (Hard Constraints) ให้อัตโนมัติ
        </div>

        {/* Official Signatories Footer (Visible in Print & Preview) */}
        <div className="mt-8 grid grid-cols-2 gap-6 pt-4 text-center text-xs sm:grid-cols-4">
          <div>
            <div className="mb-6">ลงชื่อ..................................................</div>
            <div className="font-semibold">({data.institution.departmentHeadName})</div>
            <div className="text-slate-600">หัวหน้าแผนกวิชา</div>
          </div>
          <div>
            <div className="mb-6">ลงชื่อ..................................................</div>
            <div className="font-semibold">({data.institution.curriculumHeadName})</div>
            <div className="text-slate-600">หัวหน้างานพัฒนาหลักสูตรฯ</div>
          </div>
          <div>
            <div className="mb-6">ลงชื่อ..................................................</div>
            <div className="font-semibold">({data.institution.deputyDirectorName})</div>
            <div className="text-slate-600">รองผู้อำนวยการฝ่ายวิชาการ</div>
          </div>
          <div>
            <div className="mb-6">ลงชื่อ..................................................</div>
            <div className="font-semibold">({data.institution.directorName})</div>
            <div className="text-slate-600">ผู้อำนวยการ</div>
          </div>
        </div>
      </div>
    </div>
  );
};

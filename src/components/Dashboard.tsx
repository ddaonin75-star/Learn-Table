import React from 'react';
import { AppData } from '../types';
import { checkTeacherLoad } from '../utils/scheduler';
import {
  Users,
  BookOpen,
  GraduationCap,
  DoorOpen,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

interface DashboardProps {
  data: AppData;
  activeSemesterId: string;
  onNavigate: (tab: string) => void;
  onResetSeed: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  data,
  activeSemesterId,
  onNavigate,
  onResetSeed,
}) => {
  const activeSemester = data.semesters.find((s) => s.id === activeSemesterId);
  const semesterAssignments = data.assignments.filter((a) => a.semesterId === activeSemesterId);

  const teacherStats = data.teachers.map((t) => {
    const total = checkTeacherLoad(semesterAssignments, data.subjects, t.id, Boolean(t.homeRoomSlot));
    return {
      teacher: t,
      total,
      ok: total >= 18 && total <= 50,
    };
  });

  const outOfRangeCount = teacherStats.filter((s) => !s.ok).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">ภาพรวมระบบจัดตารางสอน</h2>
          <p className="text-sm text-slate-600">
            {data.institution.name} • ภาคเรียนที่ {activeSemester?.term ?? '-'}/{activeSemester?.academicYear ?? '-'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onResetSeed}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            โหลดข้อมูลตั้งต้นจาก Excel
          </button>
          <button
            onClick={() => onNavigate('timetable')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <Sparkles className="h-4 w-4" />
            ไปหน้าจัดตารางสอน
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">ครูผู้สอน</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data.teachers.length}</p>
          <p className="text-xs text-slate-500">คน</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">รายวิชา</span>
            <BookOpen className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data.subjects.length}</p>
          <p className="text-xs text-slate-500">วิชา</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">กลุ่มเรียน</span>
            <GraduationCap className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data.studentGroups.length}</p>
          <p className="text-xs text-slate-500">กลุ่ม</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">ห้องเรียน</span>
            <DoorOpen className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data.rooms.length}</p>
          <p className="text-xs text-slate-500">ห้อง</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">คาบที่จัดลงตารางแล้ว</span>
            <Calendar className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {data.scheduleSlots.filter((s) => s.semesterId === activeSemesterId && s.type === 'class').length}
          </p>
          <p className="text-xs text-slate-500">คาบสอน</p>
        </div>
      </div>

      {/* Constraints Summary */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-slate-900">เงื่อนไขหลัก (Hard Constraints)</h3>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              จัดการเรียนการสอน วันจันทร์–ศุกร์ (วันละ 11 คาบ: 08:30–19:30 น.)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ผู้เรียนทุกกลุ่มได้พัก 1 คาบต่อวัน (คาบ 4 หรือ คาบ 5)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              สงวนวันพุธ คาบ 8–9 (15:30–17:30 น.) เป็นคาบกิจกรรม
            </li>
            <li className="flex items-center gap-2">
              {outOfRangeCount === 0 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              )}
              ครูแต่ละคนมีคาบสอน 18–50 คาบ/สัปดาห์ (
              {outOfRangeCount === 0 ? 'ผ่านครบทุกคน' : `มี ${outOfRangeCount} ท่านที่อยู่นอกช่วง`})
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-semibold text-slate-900">เงื่อนไขรอง (Soft Constraints)</h3>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              กำหนดวัน/คาบที่ครูไม่สะดวกสอนได้รายบุคคล (ในหน้าข้อมูลครู)
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              กำหนดคาบ Home Room 1 คาบต่อสัปดาห์ให้ครูแต่ละคนได้
            </li>
          </ul>
          <button
            onClick={() => onNavigate('assignments')}
            className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            ปรับแต่งการมอบหมายรายวิชาเพื่อเกลี่ยภาระงานครู →
          </button>
        </div>
      </div>

      {/* Teacher Workload Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            สรุปภาระงานครูผู้สอนรายสัปดาห์ (เกณฑ์ 18–50 คาบ รวมกิจกรรม 2 คาบ + Home Room)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">รหัส</th>
                <th className="px-5 py-3">ชื่อ-สกุล</th>
                <th className="px-5 py-3">ตำแหน่ง</th>
                <th className="px-5 py-3 text-center">คาบรวม/สัปดาห์</th>
                <th className="px-5 py-3">สถานะเกณฑ์ (18–50)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teacherStats.map(({ teacher, total, ok }) => (
                <tr key={teacher.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{teacher.code}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{teacher.name}</td>
                  <td className="px-5 py-3 text-slate-600">{teacher.position || 'ครูผู้สอน'}</td>
                  <td className="px-5 py-3 text-center font-semibold">{total}</td>
                  <td className="px-5 py-3">
                    {ok ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> ผ่านเกณฑ์
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> {total < 18 ? 'น้อยกว่า 18 คาบ' : 'เกิน 50 คาบ'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

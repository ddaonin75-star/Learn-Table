import React, { useState } from 'react';
import { AppData, CourseAssignment } from '../types';
import { checkTeacherLoad } from '../utils/scheduler';
import { Plus, Trash2, Users } from 'lucide-react';

interface AssignmentsPageProps {
  data: AppData;
  activeSemesterId: string;
  onUpdate: (newData: AppData) => void;
}

export const AssignmentsPage: React.FC<AssignmentsPageProps> = ({
  data,
  activeSemesterId,
  onUpdate,
}) => {
  const [subjectId, setSubjectId] = useState(data.subjects[0]?.id || '');
  const [teacherId, setTeacherId] = useState(data.teachers[0]?.id || '');
  const [roomId, setRoomId] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [filterTeacherId, setFilterTeacherId] = useState('');

  const semesterAssignments = data.assignments.filter((a) => a.semesterId === activeSemesterId);
  const filteredAssignments = filterTeacherId
    ? semesterAssignments.filter((a) => a.teacherId === filterTeacherId)
    : semesterAssignments;

  const toggleGroup = (gId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(gId) ? prev.filter((id) => id !== gId) : [...prev, gId]
    );
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !teacherId || selectedGroups.length === 0) return;
    const newAsg: CourseAssignment = {
      id: `asg-${Date.now()}`,
      semesterId: activeSemesterId,
      subjectId,
      teacherId,
      groupIds: selectedGroups,
      roomId,
      isCombined: selectedGroups.length > 1,
    };
    onUpdate({ ...data, assignments: [...data.assignments, newAsg] });
    setSelectedGroups([]);
  };

  const handleDelete = (id: string) => {
    onUpdate({
      ...data,
      assignments: data.assignments.filter((a) => a.id !== id),
      scheduleSlots: data.scheduleSlots.filter((s) => s.assignmentId !== id),
    });
  };

  const subMap = new Map(data.subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(data.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(data.studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(data.rooms.map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">มอบหมายรายวิชาและภาระงานสอน</h2>
        <p className="text-sm text-slate-600">
          จับคู่รายวิชา ครูผู้สอน กลุ่มเรียน (เลือกได้มากกว่า 1 กลุ่มสำหรับเรียนรวม) และห้องเรียน
        </p>
      </div>

      {/* Add Assignment Form */}
      <form onSubmit={handleAdd} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">รายวิชา</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} {s.name} ({s.totalHours} ชม.)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">ครูผู้สอน</label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {data.teachers.map((t) => {
                const load = checkTeacherLoad(semesterAssignments, data.subjects, t.id, Boolean(t.homeRoomSlot));
                return (
                  <option key={t.id} value={t.id}>
                    {t.name} (ปัจจุบัน {load} คาบ)
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">ห้องเรียน</label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">-- จัดห้องว่างให้อัตโนมัติ --</option>
              {data.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} - {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">
            เลือกกลุ่มเรียน (เลือกหลายกลุ่ม = เรียนรวม)
          </label>
          <div className="flex flex-wrap gap-2">
            {data.studentGroups.map((g) => {
              const active = selectedGroups.includes(g.id);
              return (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => toggleGroup(g.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {g.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={selectedGroups.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> เพิ่มการมอบหมาย
          </button>
        </div>
      </form>

      {/* Filter & List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Users className="h-4 w-4 text-indigo-600" />
            รายการมอบหมายทั้งหมด ({filteredAssignments.length} รายการ)
          </div>
          <select
            value={filterTeacherId}
            onChange={(e) => setFilterTeacherId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="">แสดงครูทุกท่าน</option>
            {data.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">รายวิชา</th>
                <th className="px-4 py-3 text-center">ชม.</th>
                <th className="px-4 py-3">กลุ่มเรียน</th>
                <th className="px-4 py-3">ครูผู้สอน</th>
                <th className="px-4 py-3">ห้องเรียน</th>
                <th className="px-4 py-3 text-right">ลบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssignments.map((a) => {
                const sub = subMap.get(a.subjectId);
                const teacher = teacherMap.get(a.teacherId);
                const room = roomMap.get(a.roomId);
                return (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <div className="font-mono text-xs text-slate-500">{sub?.code}</div>
                      <div className="font-medium text-slate-900">{sub?.name}</div>
                    </td>
                    <td className="px-4 py-2.5 text-center font-semibold">{sub?.totalHours ?? 0}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {a.groupIds.map((gId) => (
                          <span
                            key={gId}
                            className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
                          >
                            {groupMap.get(gId)?.shortName ?? gId}
                          </span>
                        ))}
                        {a.groupIds.length > 1 && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                            เรียนรวม
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-800">{teacher?.name}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {room ? `${room.code} (${room.name})` : 'อัตโนมัติ'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => handleDelete(a.id)} className="text-rose-600 hover:text-rose-800">
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

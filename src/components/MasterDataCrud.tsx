import React, { useState } from 'react';
import {
  AppData,
  DAYS,
  Department,
  PERIODS,
  Room,
  Semester,
  SlotCoord,
  StudentGroup,
  Subject,
  Teacher,
} from '../types';
import { Plus, Trash2, Edit3, Check, X, Clock } from 'lucide-react';

interface MasterDataCrudProps {
  data: AppData;
  onUpdate: (newData: AppData) => void;
}

type CrudTab =
  | 'teachers'
  | 'subjects'
  | 'groups'
  | 'departments'
  | 'rooms'
  | 'semesters'
  | 'institution';

export const MasterDataCrud: React.FC<MasterDataCrudProps> = ({ data, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<CrudTab>('teachers');

  // Teacher modal for Soft Constraints (unavailable slots + homeroom)
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [newTeacher, setNewTeacher] = useState({ code: '', name: '', degree: '', position: '', departmentId: data.departments[0]?.id || '' });

  const [newSubject, setNewSubject] = useState({ code: '', name: '', theoryHours: 1, practiceHours: 2, credits: 2, totalHours: 3 });
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);

  const [newGroup, setNewGroup] = useState<{ code: string; name: string; shortName: string; level: 'ปวช.' | 'ปวส.'; studentCount: number; departmentId: string }>({
    code: '', name: '', shortName: '', level: 'ปวช.', studentCount: 30, departmentId: data.departments[0]?.id || '',
  });
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);

  const [newDept, setNewDept] = useState({ code: '', name: '' });
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);

  const [newRoom, setNewRoom] = useState<{ code: string; name: string; type: Room['type']; capacity: number }>({
    code: '', name: '', type: 'lab', capacity: 40,
  });
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);

  const [newSem, setNewSem] = useState({ term: 1, academicYear: '2569' });

  const [instForm, setInstForm] = useState(data.institution);
  const [instSaved, setInstSaved] = useState(false);

  const tabs: { id: CrudTab; label: string }[] = [
    { id: 'teachers', label: '1. ข้อมูลครู' },
    { id: 'subjects', label: '2. ข้อมูลรายวิชา' },
    { id: 'groups', label: '3. ข้อมูลกลุ่มเรียน' },
    { id: 'departments', label: '4. ข้อมูลแผนกวิชา' },
    { id: 'rooms', label: '5. ข้อมูลห้องเรียน' },
    { id: 'semesters', label: '6. ข้อมูลภาคเรียน' },
    { id: 'institution', label: '7. ข้อมูลสถานศึกษา' },
  ];

  // --- Teachers CRUD ---
  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacher.code || !newTeacher.name) return;
    const t: Teacher = {
      id: `t-${Date.now()}`,
      ...newTeacher,
      unavailableSlots: [],
      homeRoomSlot: null,
    };
    onUpdate({ ...data, teachers: [...data.teachers, t] });
    setNewTeacher({ code: '', name: '', degree: '', position: '', departmentId: data.departments[0]?.id || '' });
  };

  const handleDeleteTeacher = (id: string) => {
    onUpdate({
      ...data,
      teachers: data.teachers.filter((t) => t.id !== id),
      assignments: data.assignments.filter((a) => a.teacherId !== id),
    });
  };

  const toggleUnavailable = (slot: SlotCoord) => {
    if (!editingTeacher) return;
    const exists = editingTeacher.unavailableSlots.some((u) => u.day === slot.day && u.period === slot.period);
    const updatedSlots = exists
      ? editingTeacher.unavailableSlots.filter((u) => !(u.day === slot.day && u.period === slot.period))
      : [...editingTeacher.unavailableSlots, slot];
    setEditingTeacher({ ...editingTeacher, unavailableSlots: updatedSlots });
  };

  const saveEditingTeacher = () => {
    if (!editingTeacher) return;
    onUpdate({
      ...data,
      teachers: data.teachers.map((t) => (t.id === editingTeacher.id ? editingTeacher : t)),
    });
    setEditingTeacher(null);
  };

  // --- Subjects CRUD ---
  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.code || !newSubject.name) return;
    if (editingSubjectId) {
      onUpdate({
        ...data,
        subjects: data.subjects.map((s) => (s.id === editingSubjectId ? { id: s.id, ...newSubject } : s)),
      });
      setEditingSubjectId(null);
    } else {
      const s: Subject = { id: `sub-${Date.now()}`, ...newSubject };
      onUpdate({ ...data, subjects: [...data.subjects, s] });
    }
    setNewSubject({ code: '', name: '', theoryHours: 1, practiceHours: 2, credits: 2, totalHours: 3 });
  };

  // --- Groups CRUD ---
  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroup.code || !newGroup.name) return;
    if (editingGroupId) {
      onUpdate({
        ...data,
        studentGroups: data.studentGroups.map((g) => (g.id === editingGroupId ? { id: g.id, ...newGroup } : g)),
      });
      setEditingGroupId(null);
    } else {
      const g: StudentGroup = { id: `grp-${Date.now()}`, ...newGroup };
      onUpdate({ ...data, studentGroups: [...data.studentGroups, g] });
    }
    setNewGroup({ code: '', name: '', shortName: '', level: 'ปวช.', studentCount: 30, departmentId: data.departments[0]?.id || '' });
  };

  // --- Departments CRUD ---
  const handleSaveDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDept.code || !newDept.name) return;
    if (editingDeptId) {
      onUpdate({
        ...data,
        departments: data.departments.map((d) => (d.id === editingDeptId ? { id: d.id, ...newDept } : d)),
      });
      setEditingDeptId(null);
    } else {
      const d: Department = { id: `dept-${Date.now()}`, ...newDept };
      onUpdate({ ...data, departments: [...data.departments, d] });
    }
    setNewDept({ code: '', name: '' });
  };

  // --- Rooms CRUD ---
  const handleSaveRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoom.code || !newRoom.name) return;
    if (editingRoomId) {
      onUpdate({
        ...data,
        rooms: data.rooms.map((r) => (r.id === editingRoomId ? { id: r.id, ...newRoom } : r)),
      });
      setEditingRoomId(null);
    } else {
      const r: Room = { id: `room-${Date.now()}`, ...newRoom };
      onUpdate({ ...data, rooms: [...data.rooms, r] });
    }
    setNewRoom({ code: '', name: '', type: 'lab', capacity: 40 });
  };

  // --- Semesters CRUD ---
  const handleAddSemester = (e: React.FormEvent) => {
    e.preventDefault();
    const s: Semester = {
      id: `sem-${newSem.term}-${newSem.academicYear}-${Date.now()}`,
      term: Number(newSem.term),
      academicYear: newSem.academicYear,
      isActive: false,
    };
    onUpdate({ ...data, semesters: [...data.semesters, s] });
  };

  const setActiveSemester = (id: string) => {
    onUpdate({
      ...data,
      semesters: data.semesters.map((s) => ({ ...s, isActive: s.id === id })),
    });
  };

  // --- Institution ---
  const handleSaveInstitution = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate({ ...data, institution: instForm });
    setInstSaved(true);
    setTimeout(() => setInstSaved(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">จัดการข้อมูลพื้นฐาน (CRUD)</h2>
        <p className="text-sm text-slate-600">เพิ่ม แก้ไข ลบ ข้อมูลหลักทั้ง 7 ส่วน และตั้งค่าเงื่อนไขรองของครูผู้สอน</p>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              activeTab === t.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. TEACHERS */}
      {activeTab === 'teachers' && (
        <div className="space-y-4">
          <form onSubmit={handleAddTeacher} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-6">
            <input
              placeholder="รหัสครู (เช่น 901011)"
              value={newTeacher.code}
              onChange={(e) => setNewTeacher({ ...newTeacher, code: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="ชื่อ-สกุล"
              value={newTeacher.name}
              onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              required
            />
            <input
              placeholder="วุฒิการศึกษา"
              value={newTeacher.degree}
              onChange={(e) => setNewTeacher({ ...newTeacher, degree: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="ตำแหน่งพิเศษ (ถ้ามี)"
              value={newTeacher.position}
              onChange={(e) => setNewTeacher({ ...newTeacher, position: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> เพิ่มครู
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">รหัส</th>
                  <th className="px-4 py-3">ชื่อ-สกุล</th>
                  <th className="px-4 py-3">วุฒิ / ตำแหน่ง</th>
                  <th className="px-4 py-3">เงื่อนไขรอง (Soft)</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{t.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{t.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{t.degree}</div>
                      {t.position && <div className="text-indigo-600">{t.position}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>ไม่สะดวก: {t.unavailableSlots.length} คาบ</div>
                      <div>
                        Home Room:{' '}
                        {t.homeRoomSlot
                          ? `${DAYS.find((d) => d.day === t.homeRoomSlot?.day)?.short} คาบ ${t.homeRoomSlot.period}`
                          : 'ไม่กำหนด'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setEditingTeacher(JSON.parse(JSON.stringify(t)))}
                        className="mr-2 inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        <Clock className="h-3.5 w-3.5" /> แก้ไข / เงื่อนไข
                      </button>
                      <button onClick={() => handleDeleteTeacher(t.id)} className="text-rose-600 hover:text-rose-800">
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. SUBJECTS */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveSubject} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-7">
            <input
              placeholder="รหัสวิชา"
              value={newSubject.code}
              onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="ชื่อวิชา"
              value={newSubject.name}
              onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              required
            />
            <input
              type="number"
              min={0}
              placeholder="ท."
              title="ทฤษฎี"
              value={newSubject.theoryHours}
              onChange={(e) => {
                const th = Number(e.target.value);
                setNewSubject({ ...newSubject, theoryHours: th, totalHours: th + newSubject.practiceHours });
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="ป."
              title="ปฏิบัติ"
              value={newSubject.practiceHours}
              onChange={(e) => {
                const pr = Number(e.target.value);
                setNewSubject({ ...newSubject, practiceHours: pr, totalHours: newSubject.theoryHours + pr });
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="ชม./สัปดาห์"
              title="ชั่วโมงสอนต่อสัปดาห์"
              value={newSubject.totalHours}
              onChange={(e) => setNewSubject({ ...newSubject, totalHours: Number(e.target.value) })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> {editingSubjectId ? 'บันทึก' : 'เพิ่มวิชา'}
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">รหัสวิชา</th>
                  <th className="px-4 py-3">ชื่อวิชา</th>
                  <th className="px-4 py-3 text-center">ท.</th>
                  <th className="px-4 py-3 text-center">ป.</th>
                  <th className="px-4 py-3 text-center">น.</th>
                  <th className="px-4 py-3 text-center">ชม./สัปดาห์</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs">{s.code}</td>
                    <td className="px-4 py-2.5 font-medium">{s.name}</td>
                    <td className="px-4 py-2.5 text-center">{s.theoryHours}</td>
                    <td className="px-4 py-2.5 text-center">{s.practiceHours}</td>
                    <td className="px-4 py-2.5 text-center">{s.credits}</td>
                    <td className="px-4 py-2.5 text-center font-semibold text-indigo-700">{s.totalHours}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => {
                          setEditingSubjectId(s.id);
                          setNewSubject({ code: s.code, name: s.name, theoryHours: s.theoryHours, practiceHours: s.practiceHours, credits: s.credits, totalHours: s.totalHours });
                        }}
                        className="mr-2 text-indigo-600 hover:text-indigo-800"
                      >
                        <Edit3 className="inline h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onUpdate({ ...data, subjects: data.subjects.filter((x) => x.id !== s.id) })}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. STUDENT GROUPS */}
      {activeTab === 'groups' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveGroup} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-6">
            <input
              placeholder="รหัสกลุ่มเรียน"
              value={newGroup.code}
              onChange={(e) => setNewGroup({ ...newGroup, code: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="ชื่อกลุ่มเรียน"
              value={newGroup.name}
              onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              required
            />
            <input
              placeholder="ชื่อย่อ (เช่น IT.1/1)"
              value={newGroup.shortName}
              onChange={(e) => setNewGroup({ ...newGroup, shortName: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <select
              value={newGroup.level}
              onChange={(e) => setNewGroup({ ...newGroup, level: e.target.value as 'ปวช.' | 'ปวส.' })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ปวช.">ปวช.</option>
              <option value="ปวส.">ปวส.</option>
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> {editingGroupId ? 'บันทึก' : 'เพิ่มกลุ่ม'}
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">รหัส</th>
                  <th className="px-4 py-3">ชื่อกลุ่มเรียน</th>
                  <th className="px-4 py-3">ชื่อย่อ</th>
                  <th className="px-4 py-3">ระดับ</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.studentGroups.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs">{g.code}</td>
                    <td className="px-4 py-2.5 font-medium">{g.name}</td>
                    <td className="px-4 py-2.5"><span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium">{g.shortName}</span></td>
                    <td className="px-4 py-2.5">{g.level}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => {
                          setEditingGroupId(g.id);
                          setNewGroup({ code: g.code, name: g.name, shortName: g.shortName, level: g.level, studentCount: g.studentCount, departmentId: g.departmentId });
                        }}
                        className="mr-2 text-indigo-600 hover:text-indigo-800"
                      >
                        <Edit3 className="inline h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onUpdate({ ...data, studentGroups: data.studentGroups.filter((x) => x.id !== g.id) })}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveDept} className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <input
              placeholder="รหัสแผนกวิชา"
              value={newDept.code}
              onChange={(e) => setNewDept({ ...newDept, code: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="ชื่อแผนกวิชา"
              value={newDept.name}
              onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> {editingDeptId ? 'บันทึก' : 'เพิ่มแผนก'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">รหัสแผนก</th>
                  <th className="px-4 py-3">ชื่อแผนกวิชา</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.departments.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-mono">{d.code}</td>
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditingDeptId(d.id);
                          setNewDept({ code: d.code, name: d.name });
                        }}
                        className="mr-2 text-indigo-600"
                      >
                        <Edit3 className="inline h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onUpdate({ ...data, departments: data.departments.filter((x) => x.id !== d.id) })}
                        className="text-rose-600"
                      >
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. ROOMS */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveRoom} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5">
            <input
              placeholder="รหัสห้อง (เช่น IT-LAB1)"
              value={newRoom.code}
              onChange={(e) => setNewRoom({ ...newRoom, code: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="ชื่อห้องเรียน"
              value={newRoom.name}
              onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              required
            />
            <select
              value={newRoom.type}
              onChange={(e) => setNewRoom({ ...newRoom, type: e.target.value as Room['type'] })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="lab">ห้องปฏิบัติการ (Lab)</option>
              <option value="theory">ห้องทฤษฎี</option>
              <option value="enterprise">สถานประกอบการ</option>
              <option value="other">อื่นๆ</option>
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> {editingRoomId ? 'บันทึก' : 'เพิ่มห้อง'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">รหัสห้อง</th>
                  <th className="px-4 py-3">ชื่อห้องเรียน</th>
                  <th className="px-4 py-3">ประเภท</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rooms.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono text-xs">{r.code}</td>
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="px-4 py-3 text-slate-600">{r.type}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditingRoomId(r.id);
                          setNewRoom({ code: r.code, name: r.name, type: r.type, capacity: r.capacity });
                        }}
                        className="mr-2 text-indigo-600"
                      >
                        <Edit3 className="inline h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onUpdate({ ...data, rooms: data.rooms.filter((x) => x.id !== r.id) })}
                        className="text-rose-600"
                      >
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. SEMESTERS */}
      {activeTab === 'semesters' && (
        <div className="space-y-4">
          <form onSubmit={handleAddSemester} className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <select
              value={newSem.term}
              onChange={(e) => setNewSem({ ...newSem, term: Number(e.target.value) })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value={1}>ภาคเรียนที่ 1</option>
              <option value={2}>ภาคเรียนที่ 2</option>
              <option value={3}>ภาคเรียนฤดูร้อน (3)</option>
            </select>
            <input
              placeholder="ปีการศึกษา (เช่น 2569)"
              value={newSem.academicYear}
              onChange={(e) => setNewSem({ ...newSem, academicYear: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Plus className="h-4 w-4" /> เพิ่มภาคเรียน
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3">ภาคเรียนที่</th>
                  <th className="px-4 py-3">ปีการศึกษา</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.semesters.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium">ภาคเรียนที่ {s.term}</td>
                    <td className="px-4 py-3">{s.academicYear}</td>
                    <td className="px-4 py-3">
                      {s.isActive ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">ใช้งานอยู่</span>
                      ) : (
                        <button
                          onClick={() => setActiveSemester(s.id)}
                          className="rounded-md border border-slate-300 px-2.5 py-0.5 text-xs hover:bg-slate-50"
                        >
                          ตั้งเป็นภาคเรียนปัจจุบัน
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!s.isActive && (
                        <button
                          onClick={() => onUpdate({ ...data, semesters: data.semesters.filter((x) => x.id !== s.id) })}
                          className="text-rose-600"
                        >
                          <Trash2 className="inline h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. INSTITUTION */}
      {activeTab === 'institution' && (
        <form onSubmit={handleSaveInstitution} className="max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">ชื่อสถานศึกษา</label>
            <input
              value={instForm.name}
              onChange={(e) => setInstForm({ ...instForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">หัวหน้าแผนกวิชา (ผู้ลงนาม)</label>
              <input
                value={instForm.departmentHeadName}
                onChange={(e) => setInstForm({ ...instForm, departmentHeadName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">หัวหน้างานพัฒนาหลักสูตรฯ (ผู้ลงนาม)</label>
              <input
                value={instForm.curriculumHeadName}
                onChange={(e) => setInstForm({ ...instForm, curriculumHeadName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">รองผู้อำนวยการฝ่ายวิชาการ (ผู้ลงนาม)</label>
              <input
                value={instForm.deputyDirectorName}
                onChange={(e) => setInstForm({ ...instForm, deputyDirectorName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">ผู้อำนวยการ (ผู้ลงนาม)</label>
              <input
                value={instForm.directorName}
                onChange={(e) => setInstForm({ ...instForm, directorName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              <Check className="h-4 w-4" /> บันทึกข้อมูลสถานศึกษา
            </button>
            {instSaved && <span className="text-sm text-emerald-600">บันทึกเรียบร้อยแล้ว</span>}
          </div>
        </form>
      )}

      {/* Teacher Edit & Soft Constraints Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">แก้ไขข้อมูลครู & เงื่อนไขรอง (Soft Constraints)</h3>
              <button onClick={() => setEditingTeacher(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">ชื่อ-สกุล</label>
                <input
                  value={editingTeacher.name}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">ตำแหน่ง</label>
                <input
                  value={editingTeacher.position}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, position: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Soft Constraint 2: Home Room */}
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="mb-2 text-sm font-semibold text-slate-800">กำหนดคาบ Home Room (1 คาบ)</h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={editingTeacher.homeRoomSlot?.day ?? ''}
                  onChange={(e) => {
                    const d = e.target.value ? (Number(e.target.value) as Teacher['homeRoomSlot'] extends null ? never : 1) : null;
                    setEditingTeacher({
                      ...editingTeacher,
                      homeRoomSlot: d ? { day: d, period: editingTeacher.homeRoomSlot?.period ?? 1 } : null,
                    });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- ไม่กำหนด --</option>
                  {DAYS.map((d) => (
                    <option key={d.day} value={d.day}>{d.label}</option>
                  ))}
                </select>
                <select
                  disabled={!editingTeacher.homeRoomSlot}
                  value={editingTeacher.homeRoomSlot?.period ?? 1}
                  onChange={(e) =>
                    editingTeacher.homeRoomSlot &&
                    setEditingTeacher({
                      ...editingTeacher,
                      homeRoomSlot: { ...editingTeacher.homeRoomSlot, period: Number(e.target.value) as 1 },
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
                >
                  {PERIODS.map((p) => (
                    <option key={p.period} value={p.period}>คาบ {p.period} ({p.time})</option>
                  ))}
                </select>
                <select
                  disabled={!editingTeacher.homeRoomSlot}
                  value={editingTeacher.homeRoomGroupId ?? ''}
                  onChange={(e) => setEditingTeacher({ ...editingTeacher, homeRoomGroupId: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
                >
                  <option value="">-- กลุ่มเรียน (ไม่ระบุ) --</option>
                  {data.studentGroups.map((g) => (
                    <option key={g.id} value={g.id}>{g.shortName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Soft Constraint 1: Unavailable Slots */}
            <div className="mb-5">
              <h4 className="mb-2 text-sm font-semibold text-slate-800">
                เลือกวัน/คาบ ที่ไม่ต้องการสอน (คลิกเพื่อสลับสถานะ)
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-center text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-200 p-1.5">วัน / คาบ</th>
                      {PERIODS.map((p) => (
                        <th key={p.period} className="border border-slate-200 p-1">
                          <div>{p.period}</div>
                          <div className="text-[10px] font-normal text-slate-500">{p.time}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS.map((d) => (
                      <tr key={d.day}>
                        <td className="border border-slate-200 bg-slate-50 p-1.5 font-medium">{d.short}</td>
                        {PERIODS.map((p) => {
                          const isActivity = d.day === 3 && (p.period === 8 || p.period === 9);
                          const isUnavail = editingTeacher.unavailableSlots.some(
                            (u) => u.day === d.day && u.period === p.period
                          );
                          return (
                            <td key={p.period} className="border border-slate-200 p-0.5">
                              <button
                                type="button"
                                disabled={isActivity}
                                onClick={() => toggleUnavailable({ day: d.day, period: p.period })}
                                className={`h-7 w-full rounded text-[11px] font-medium ${
                                  isActivity
                                    ? 'cursor-not-allowed bg-amber-100 text-amber-700'
                                    : isUnavail
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-slate-50 text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                {isActivity ? 'กิจ' : isUnavail ? 'ไม่ว่าง' : 'ว่าง'}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={saveEditingTeacher}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                บันทึกการเปลี่ยนแปลง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

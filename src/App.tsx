import { useEffect, useState } from 'react';
import { AppData } from './types';
import { EXCEL_SEED_DATA } from './data/seedData';
import { loadAppData, saveAppData, SyncStatus } from './services/dataService';
import { Dashboard } from './components/Dashboard';
import { MasterDataCrud } from './components/MasterDataCrud';
import { AssignmentsPage } from './components/AssignmentsPage';
import { TimetablePage } from './components/TimetablePage';
import {
  LayoutDashboard,
  Database,
  ClipboardList,
  CalendarDays,
  Cloud,
  HardDrive,
} from 'lucide-react';

type MainTab = 'dashboard' | 'crud' | 'assignments' | 'timetable';

export function App() {
  const [data, setData] = useState<AppData>(EXCEL_SEED_DATA);
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: 'local',
    message: 'กำลังเชื่อมต่อ...',
  });

  useEffect(() => {
    loadAppData().then(({ data: loaded, status }) => {
      setData(loaded);
      setSyncStatus(status);
      setLoading(false);
    });
  }, []);

  const handleUpdate = async (newData: AppData) => {
    setData(newData);
    const status = await saveAppData(newData);
    setSyncStatus(status);
  };

  const handleResetSeed = async () => {
    if (!window.confirm('ต้องการรีเซ็ตข้อมูลทั้งหมดกลับเป็นข้อมูลตั้งต้นจากไฟล์ Excel หรือไม่?')) return;
    await handleUpdate(EXCEL_SEED_DATA);
  };

  const activeSemesterId =
    data.semesters.find((s) => s.isActive)?.id || data.semesters[0]?.id || 'sem-2-2569';

  const navItems: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'ภาพรวม', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'crud', label: 'ข้อมูลพื้นฐาน (CRUD)', icon: <Database className="h-4 w-4" /> },
    { id: 'assignments', label: 'มอบหมายรายวิชา', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'timetable', label: 'จัดตารางสอน', icon: <CalendarDays className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold shadow-sm">
              LT
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Learn-Table</h1>
              <p className="text-xs text-slate-500">{data.institution.name}</p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  activeTab === item.id
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              syncStatus.mode === 'firebase'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
            title={syncStatus.message}
          >
            {syncStatus.mode === 'firebase' ? (
              <Cloud className="h-3.5 w-3.5" />
            ) : (
              <HardDrive className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{syncStatus.message}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 print:max-w-none print:p-0">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-500">
            กำลังโหลดข้อมูล...
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard
                data={data}
                activeSemesterId={activeSemesterId}
                onNavigate={(t) => setActiveTab(t as MainTab)}
                onResetSeed={handleResetSeed}
              />
            )}
            {activeTab === 'crud' && (
              <MasterDataCrud data={data} onUpdate={handleUpdate} />
            )}
            {activeTab === 'assignments' && (
              <AssignmentsPage
                data={data}
                activeSemesterId={activeSemesterId}
                onUpdate={handleUpdate}
              />
            )}
            {activeTab === 'timetable' && (
              <TimetablePage
                data={data}
                activeSemesterId={activeSemesterId}
                onUpdate={handleUpdate}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;

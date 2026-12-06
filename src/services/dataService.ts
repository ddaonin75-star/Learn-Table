import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { AppData } from '../types';
import { EXCEL_SEED_DATA } from '../data/seedData';

const LOCAL_STORAGE_KEY = 'learn_table_app_data_v1';
const FIRESTORE_DOC_PATH = 'appState/main';

export interface SyncStatus {
  mode: 'firebase' | 'local';
  message: string;
}

export async function loadAppData(): Promise<{ data: AppData; status: SyncStatus }> {
  // Always keep a fast local cache, and try syncing from Firestore
  try {
    const docRef = doc(db, FIRESTORE_DOC_PATH);
    const snap = await Promise.race([
      getDoc(docRef),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 4500)),
    ]);

    if (snap.exists()) {
      const data = snap.data() as AppData;
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
      return { data, status: { mode: 'firebase', message: 'เชื่อมต่อ Firebase Firestore สำเร็จ' } };
    }

    // Document does not exist yet: seed Firestore with Excel data
    await setDoc(docRef, EXCEL_SEED_DATA);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(EXCEL_SEED_DATA));
    return { data: EXCEL_SEED_DATA, status: { mode: 'firebase', message: 'นำเข้าข้อมูลตั้งต้นสู่ Firebase แล้ว' } };
  } catch (err) {
    console.warn('Firestore unavailable, falling back to localStorage:', err);
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      return {
        data: JSON.parse(cached) as AppData,
        status: { mode: 'local', message: 'โหมดออฟไลน์ (บันทึกในเครื่อง / Firestore ยังไม่เปิดสิทธิ์)' },
      };
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(EXCEL_SEED_DATA));
    return {
      data: EXCEL_SEED_DATA,
      status: { mode: 'local', message: 'โหมดออฟไลน์ (ใช้ข้อมูลตั้งต้นจาก Excel)' },
    };
  }
}

export async function saveAppData(data: AppData): Promise<SyncStatus> {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  try {
    const docRef = doc(db, FIRESTORE_DOC_PATH);
    await Promise.race([
      setDoc(docRef, data),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Firestore save timeout')), 4500)),
    ]);
    return { mode: 'firebase', message: 'บันทึกลง Firebase แล้ว' };
  } catch (err) {
    console.warn('Firestore save failed, saved to localStorage:', err);
    return { mode: 'local', message: 'บันทึกในเครื่องแล้ว (Firestore ไม่ตอบสนอง)' };
  }
}

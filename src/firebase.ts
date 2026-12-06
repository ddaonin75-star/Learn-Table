import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCGe3lkN20y-yZA6RMbKSZZiJuwinI50Jc',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'learn-table-b14bd.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'learn-table-b14bd',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'learn-table-b14bd.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '857338090041',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:857338090041:web:3ce1c6b0d8634894fb73e8',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

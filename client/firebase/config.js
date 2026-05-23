import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyAB2Bxvzy-Voq4I83Z06XvQ3_hijEQ70wg",
  authDomain: "schoolbustracker-c6e2a.firebaseapp.com",
  projectId: "schoolbustracker-c6e2a",
  storageBucket: "schoolbustracker-c6e2a.firebasestorage.app",
  messagingSenderId: "331412974158",
  appId: "1:331412974158:web:27dba00afe94732096311f"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

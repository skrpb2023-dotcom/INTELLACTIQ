import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';

import firebaseConfigData from '../../firebase-applet-config.json';

const config = firebaseConfigData as {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
};

let app: any = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let isConfigured = false;

try {
  if (config && config.projectId && config.apiKey) {
    app = !getApps().length ? initializeApp(config) : getApp();
    
    // Connect to specific database if provided, or default
    const dbId = config.firestoreDatabaseId && config.firestoreDatabaseId !== '(default)'
      ? config.firestoreDatabaseId
      : undefined;

    db = dbId ? getFirestore(app, dbId) : getFirestore(app);
    auth = getAuth(app);
    isConfigured = true;
    console.log(`[Firebase] Initialized Firestore successfully (dbId: ${dbId || 'default'})`);
  } else {
    console.warn('[Firebase] Config incomplete or missing. Falling back to local storage.');
  }
} catch (err) {
  console.error('[Firebase] Initialization error:', err);
}

export { app, db, auth, isConfigured };

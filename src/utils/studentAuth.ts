import { doc, getDoc, setDoc, collection, onSnapshot } from 'firebase/firestore';
import { db, isConfigured } from '../lib/firebase';
import { DoubtItem } from '../types';
import { AppStats } from './storage';

export interface StudentAccount {
  username: string; // Cleaned student name
  displayName: string;
  passwordEncrypted: string;
  createdAt: string;
  updatedAt: string;
  stats?: AppStats;
  doubts?: DoubtItem[];
}

const COLLECTIONS = {
  STUDENT_ACCOUNTS: 'student_accounts'
};

// Encryption secret vault key for secure password protection
const VAULT_KEY = 'IQ_STUDENT_VAULT_KEY_2026_X98';

export function encryptStudentPassword(plainText: string): string {
  if (!plainText) return '';
  let result = '';
  for (let i = 0; i < plainText.length; i++) {
    const charCode = plainText.charCodeAt(i) ^ VAULT_KEY.charCodeAt(i % VAULT_KEY.length);
    result += charCode.toString(16).padStart(4, '0');
  }
  return `enc_v1_${result}`;
}

export function decryptStudentPassword(encryptedText: string): string {
  if (!encryptedText) return '';
  if (!encryptedText.startsWith('enc_v1_')) return encryptedText;
  const hex = encryptedText.replace('enc_v1_', '');
  let result = '';
  for (let i = 0; i < hex.length; i += 4) {
    const charCode = parseInt(hex.substring(i, i + 4), 16) ^ VAULT_KEY.charCodeAt((i / 4) % VAULT_KEY.length);
    result += String.fromCharCode(charCode);
  }
  return result;
}

// Retrieve student account from Firestore or LocalStorage
export async function getStudentAccount(username: string): Promise<StudentAccount | null> {
  const cleanKey = username.trim().toLowerCase();
  if (!cleanKey) return null;

  // 1. Check LocalStorage
  const localRaw = localStorage.getItem(`intellactiq_acc_${cleanKey}`);
  let localAcc: StudentAccount | null = null;
  if (localRaw) {
    try {
      localAcc = JSON.parse(localRaw);
    } catch (e) {
      console.warn('Failed parsing local account', e);
    }
  }

  // 2. Check Firestore
  if (db && isConfigured) {
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.STUDENT_ACCOUNTS, cleanKey));
      if (snap.exists()) {
        const firestoreAcc = snap.data() as StudentAccount;
        localStorage.setItem(`intellactiq_acc_${cleanKey}`, JSON.stringify(firestoreAcc));
        return firestoreAcc;
      }
    } catch (err) {
      console.warn('Error reading student account from Firestore:', err);
    }
  }

  return localAcc;
}

// Save or update student account in Firestore and LocalStorage
export async function saveStudentAccount(account: StudentAccount): Promise<void> {
  const cleanKey = account.username.trim().toLowerCase();
  if (!cleanKey) return;

  const now = new Date().toISOString();
  const updatedAccount: StudentAccount = {
    ...account,
    updatedAt: now
  };

  // Save to LocalStorage
  localStorage.setItem(`intellactiq_acc_${cleanKey}`, JSON.stringify(updatedAccount));

  // Save to Firestore
  if (db && isConfigured) {
    try {
      await setDoc(doc(db, COLLECTIONS.STUDENT_ACCOUNTS, cleanKey), updatedAccount, { merge: true });
    } catch (err) {
      console.warn('Error saving student account to Firestore:', err);
    }
  }
}

// Reset student password independently
export async function resetStudentPassword(username: string, newPasswordPlain: string): Promise<boolean> {
  const cleanKey = username.trim().toLowerCase();
  if (!cleanKey || !newPasswordPlain) return false;

  const existingAccount = await getStudentAccount(cleanKey);
  const newEncrypted = encryptStudentPassword(newPasswordPlain.trim());

  if (existingAccount) {
    existingAccount.passwordEncrypted = newEncrypted;
    existingAccount.updatedAt = new Date().toISOString();
    await saveStudentAccount(existingAccount);
    return true;
  } else {
    // Create new account if not present
    const newAcc: StudentAccount = {
      username: username.trim(),
      displayName: username.trim(),
      passwordEncrypted: newEncrypted,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stats: {
        quizzesTaken: 0,
        mcqAnswered: 0,
        mcqCorrect: 0,
        laqReviewed: 0,
        activityDates: []
      },
      doubts: []
    };
    await saveStudentAccount(newAcc);
    return true;
  }
}

// Subscribe to all student accounts for Admin view
export function subscribeToStudentAccounts(callback: (accountsMap: Record<string, StudentAccount>) => void): () => void {
  if (!db || !isConfigured) {
    const localAccounts: Record<string, StudentAccount> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('intellactiq_acc_')) {
        try {
          const acc = JSON.parse(localStorage.getItem(key) || '') as StudentAccount;
          if (acc && acc.username) {
            localAccounts[acc.username.toLowerCase()] = acc;
          }
        } catch (e) {}
      }
    }
    callback(localAccounts);
    return () => {};
  }

  try {
    const unsub = onSnapshot(collection(db, COLLECTIONS.STUDENT_ACCOUNTS), (snapshot) => {
      const accountsMap: Record<string, StudentAccount> = {};
      snapshot.forEach((docSnap) => {
        const acc = docSnap.data() as StudentAccount;
        if (acc && acc.username) {
          accountsMap[acc.username.toLowerCase()] = acc;
        }
      });
      callback(accountsMap);
    }, (err) => {
      console.warn('Error listening to student accounts:', err);
    });
    return unsub;
  } catch (err) {
    console.error(err);
    return () => {};
  }
}

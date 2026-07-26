// Firebase SDK Initialization and Helper Module
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInAnonymously as firebaseSignInAnonymously, 
  signOut as firebaseSignOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  orderBy, 
  limit, 
  getDocs,
  onSnapshot
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let app = null;
let auth = null;
let db = null;
let isFirebaseConfigured = false;

// Check if Firebase env vars are present
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== 'your_api_key_here') {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    isFirebaseConfigured = true;
    console.log('🔥 Firebase initialized successfully!');
  } catch (e) {
    console.warn('Firebase initialization error, fallback to LocalStorage mode:', e);
  }
} else {
  console.log('ℹ️ Firebase config missing in .env. Running in LocalStorage Fallback Mode.');
}

// Google Login
export async function loginWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase가 설정되지 않았습니다. .env 파일에 Firebase 키를 설정해주세요.');
  }
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

// Anonymous Login
export async function loginAnonymously() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase가 설정되지 않았습니다. .env 파일에 Firebase 키를 설정해주세요.');
  }
  const result = await firebaseSignInAnonymously(auth);
  return result.user;
}

// Sign Out
export async function logoutUser() {
  if (isFirebaseConfigured && auth) {
    await firebaseSignOut(auth);
  }
}

// Auth State Listener
export function subscribeAuthState(callback) {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, callback);
  } else {
    // Local fallback listener
    callback(null);
    return () => {};
  }
}

// Save User Profile & Score to Firestore
export async function saveUserToFirestore(userData) {
  if (!isFirebaseConfigured || !db || !userData.uid) return;
  try {
    const userRef = doc(db, 'users', userData.uid);
    await setDoc(userRef, {
      name: userData.name,
      gold: userData.gold,
      clears: userData.clears,
      bossClears: userData.bossClears,
      bestBossTime: userData.bestBossTime,
      isAnonymous: userData.isAnonymous || false,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (e) {
    console.error('Firestore save error:', e);
  }
}

// Fetch Top Rankings from Firestore
export async function fetchFirestoreRankings(type = 'gold') {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const usersRef = collection(db, 'users');
    let q;
    if (type === 'gold') {
      q = query(usersRef, orderBy('gold', 'desc'), limit(10));
    } else if (type === 'clears') {
      q = query(usersRef, orderBy('clears', 'desc'), limit(10));
    } else if (type === 'bossTime') {
      q = query(usersRef, orderBy('bestBossTime', 'asc'), limit(10));
    }

    const querySnapshot = await getDocs(q);
    const rankings = [];
    querySnapshot.forEach((doc) => {
      rankings.push({ id: doc.id, ...doc.data() });
    });
    return rankings;
  } catch (e) {
    console.error('Firestore fetch rankings error:', e);
    return null;
  }
}

export { isFirebaseConfigured };

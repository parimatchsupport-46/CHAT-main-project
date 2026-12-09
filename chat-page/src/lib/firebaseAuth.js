/**
 * Firebase Auth — sirf Firestore rules ke liye.
 *
 * Naye project (`chat-main-project`) me Firestore rules band hain
 * (`allow read, write: if request.auth != null`), isliye **anonimous session**
 * chahiye hota hai — warna har read/write 403 PERMISSION_DENIED deta hai.
 *
 * User app me koi login screen nahi hai: ye background me silently sign-in
 * karta hai, user ko kuch dikhta nahi. Session khud yaad rehta hai.
 */
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { firebaseConfig } from './config.js';

let authPromise = null;

const bootAuth = async () => {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  // already signed in (Firebase saved session)? to turant wapas
  const existing = await new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (u) => {
      stop();
      resolve(u);
    });
  });
  if (existing) return auth;

  await signInAnonymously(auth);
  return auth;
};

/**
 * Firestore ko chhune se pehle isse `await` karo.
 * Ek hi baar chalta hai — baad ke calls wahi promise share karte hain.
 */
export const ensureAuth = () => {
  if (!authPromise) {
    authPromise = bootAuth().catch((err) => {
      authPromise = null; // agli baar dobara try karega
      throw err;
    });
  }
  return authPromise;
};

/** Friendly reason (UI/mode banner ke liye). */
export const authReason = (err) => {
  const code = String(err?.code || '');
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return 'Firebase me Anonymous login ON nahi hai (Console → Authentication → Sign-in method)';
  }
  if (code === 'auth/configuration-not-found') {
    return 'Firebase Authentication set up nahi hai (Console → Authentication → Get started)';
  }
  if (code === 'auth/network-request-failed') {
    return 'Firebase Auth se connect nahi ho paya';
  }
  if (/permission|PERMISSION_DENIED/i.test(String(err?.message || ''))) {
    return 'Firestore rules block kar rahe hain';
  }
  return 'Firebase Auth fail hua';
};

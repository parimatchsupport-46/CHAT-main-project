/**
 * ADMIN AUTH — Firebase Authentication (email + password).
 *
 * Rules:
 *  - sirf allow-list me shamil UID hi andar aa sakta hai (ALLOWED_UIDS)
 *  - login ek baar — Firebase session localStorage me khud save hota hai,
 *    isliye page refresh / browser band karne par dobara login nahi maangta
 *  - logout par session clear
 *
 * Do mode:
 *  - firebase : asli login (auth.email signInWithPassword)
 *  - local    : Firebase config na ho to dev ke liye demo login
 *               (email: admin@helpcenter.app, password: helpcenter)
 */
import { PROFILE_KEY } from '../data/constants.js';

/**
 * Kaun admin panel khol sakta hai — Firebase user ke UID.
 * (Firebase Console → Authentication → Users → UID column)
 */
export const ALLOWED_UIDS = ['wndXYktrQPRmcBPse4OM67OYQa72'];

/** Local (Firebase na hone par) demo login — sirf development. */
export const DEMO_LOGIN = { email: 'admin@helpcenter.app', password: 'helpcenter' };

const LOGIN_FLAG = 'helpcenter.admin.loggedin.v1';
const ADMIN_CACHE = 'helpcenter.admin.display.v1';

export const authErrorMessage = (code) => {
  const map = {
    'auth/invalid-email': 'Email address theek nahi hai',
    'auth/user-disabled': 'Ye account band kar diya gaya hai',
    'auth/user-not-found': 'Is email ka koi account nahi hai',
    'auth/wrong-password': 'Password galat hai',
    'auth/invalid-credential': 'Email ya password galat hai',
    'auth/invalid-login-credentials': 'Email ya password galat hai',
    'auth/too-many-requests': 'Bahut zyada koshish — thodi der baad try karo',
    'auth/network-request-failed': 'Internet/Firebase se connect nahi ho paya',
    'auth/operation-not-allowed':
      'Firebase me Email/Password login ON nahi hai (Console → Authentication → Sign-in method)',
    'auth/configuration-not-found':
      'Firebase Authentication set up nahi hai (Console → Authentication → Get started)',
  };
  return map[code] || 'Login nahi ho paya — dobara try karo';
};

/** User object se sirf wahi cheezein rakho jo UI me chahiye. */
const shapeUser = (user) => ({
  uid: user.uid,
  email: user.email || '',
  name: user.displayName || 'Admin',
});

export const readCachedAdmin = () => {
  try {
    const raw = localStorage.getItem(ADMIN_CACHE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const cacheAdmin = (user) => {
  try {
    localStorage.setItem(ADMIN_CACHE, JSON.stringify(user));
  } catch {
    /* ignore */
  }
};

export const clearAdminCache = () => {
  try {
    localStorage.removeItem(ADMIN_CACHE);
    localStorage.removeItem(LOGIN_FLAG);
  } catch {
    /* ignore */
  }
};

/**
 * Session check — app khulte hi chalta hai.
 * Return: { status: 'in' | 'out' | 'blocked', user? }
 *   'blocked' = login sahi hai par UID allow-list me nahi
 */
export const checkSession = async (mode) => {
  if (mode !== 'firebase') {
    // local / dev mode — pichhli login yaad rakho
    let flag = false;
    try {
      flag = localStorage.getItem(LOGIN_FLAG) === '1';
    } catch {
      /* ignore */
    }
    const cached = readCachedAdmin();
    if (flag && cached) return { status: 'in', user: cached };
    return { status: 'out' };
  }

  const { getApps, initializeApp } = await import('firebase/app');
  const { getAuth, onAuthStateChanged, signOut } = await import('firebase/auth');
  const { firebaseConfig } = await import('./config.js');

  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  // onAuthStateChanged pehli baar turant fire hota hai (saved session ke saath)
  const firebaseUser = await new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (u) => {
      stop();
      resolve(u);
    });
  });

  if (!firebaseUser) return { status: 'out' };

  if (!ALLOWED_UIDS.includes(firebaseUser.uid)) {
    await signOut(auth);
    return { status: 'blocked' };
  }

  const user = shapeUser(firebaseUser);
  cacheAdmin(user);
  try {
    localStorage.setItem(LOGIN_FLAG, '1');
  } catch {
    /* ignore */
  }
  return { status: 'in', user };
};

/** Email + password se login. Throws on failure (message ready hai). */
export const signIn = async (mode, email, password) => {
  if (mode !== 'firebase') {
    if (
      email.trim().toLowerCase() !== DEMO_LOGIN.email ||
      password !== DEMO_LOGIN.password
    ) {
      throw new Error('Email ya password galat hai');
    }
    const user = { uid: 'local-admin', email: DEMO_LOGIN.email, name: 'Admin' };
    cacheAdmin(user);
    try {
      localStorage.setItem(LOGIN_FLAG, '1');
    } catch {
      /* ignore */
    }
    return { status: 'in', user };
  }

  const { getApps, initializeApp } = await import('firebase/app');
  const { getAuth, signInWithEmailAndPassword } = await import('firebase/auth');
  const { firebaseConfig } = await import('./config.js');

  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!ALLOWED_UIDS.includes(cred.user.uid)) {
      const { signOut } = await import('firebase/auth');
      await signOut(auth);
      return { status: 'blocked' };
    }
    const user = shapeUser(cred.user);
    cacheAdmin(user);
    try {
      localStorage.setItem(LOGIN_FLAG, '1');
    } catch {
      /* ignore */
    }
    return { status: 'in', user };
  } catch (err) {
    throw new Error(authErrorMessage(err?.code));
  }
};

export const signOutAdmin = async (mode) => {
  clearAdminCache();
  if (mode !== 'firebase') return;
  try {
    const { getApps, initializeApp } = await import('firebase/app');
    const { getAuth, signOut } = await import('firebase/auth');
    const { firebaseConfig } = await import('./config.js');
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    await signOut(getAuth(app));
  } catch {
    /* ignore */
  }
};

/** Support avatar ke saath admin ka pehla akshar — header me dikhane ke liye. */
export const adminInitials = (user) => {
  const source = (user?.name || user?.email || 'A').trim();
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  return letters || 'A';
};

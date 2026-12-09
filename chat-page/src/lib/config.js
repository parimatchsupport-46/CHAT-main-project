/**
 * Firebase config .env file se aata hai (dono apps me same project).
 * Values na hone par — ya Firestore enable na hone par — app LOCAL DEV MODE
 * me chalti hai (dev-server/ folder, port 4317).
 */
const env = import.meta.env;

/**
 * FALLBACK CONFIG — bahut zaroori.
 *
 * `.env` git me nahi jaati (gitignored), isliye Vercel/GitHub build ke waqt values
 * milti hi nahi → app local mode me chali jaati hai → `/api` calls → 405 error.
 *
 * Isliye values yahan bhi rakhi hain. Firebase **web config secret nahi hoti** —
 * ye browser me by design dikhti hai; asli security Firestore rules se aati hai.
 *
 * `.env` me values ho to wahi jeetengi (yani project badalna ho to `.env` kaafi hai).
 */
const FALLBACK = {
  apiKey: 'AIzaSyD64NeiCFCZ0Gro_f20NOYZ59RWNTsCO9w',
  authDomain: 'chat-main-project.firebaseapp.com',
  projectId: 'chat-main-project',
  storageBucket: 'chat-main-project.firebasestorage.app',
  messagingSenderId: '3234886080',
  appId: '1:3234886080:web:1b07d9344638c23a539825',
};

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || FALLBACK.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || FALLBACK.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || FALLBACK.projectId,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || FALLBACK.storageBucket,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || FALLBACK.messagingSenderId,
  appId: env.VITE_FIREBASE_APP_ID || FALLBACK.appId,
};

export const useFirebase = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const API_BASE = env.VITE_API_BASE || '/api';

/**
 * Attachments
 *  - Firestore doc ki limit 1 MB hoti hai, isliye bada file "chunks" me save hota hai
 *    (chats/{chatId}/messages/{id}/parts/{attId}__0000 …) aur read karte waqt joda jaata hai.
 *  - Isliye ab asli photos/PDFs bhi chalte hain: har attachment ka apna cap.
 */
export const FIREBASE_ATTACHMENT_LIMIT = 6 * 1024 * 1024; // 6 MB per file
export const LOCAL_ATTACHMENT_LIMIT = 6 * 1024 * 1024;
/** Isse chhota attachment seedha message doc me (inline) rehta hai. */
export const INLINE_ATTACHMENT_LIMIT = 600 * 1024;
/** Ek chunk me base64 characters (doc 1 MB se neeche rahe). */
export const CHUNK_CHARS = 300 * 1024;

export const MODE = useFirebase ? 'firebase' : 'local';

/**
 * FIREBASE CONFIG — seedha code me (koi .env file nahi).
 *
 * Firebase **web config secret nahi hoti** — ye browser me by design dikhti hai
 * (dekho: DevTools → Network). Asli security **Firestore rules** se aati hai,
 * isliye ise code me rakhna safe hai — `.env` ki zaroorat nahi.
 *
 * Project badalna ho to bas ye 6 line badal do (dono apps me same).
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyD64NeiCFCZ0Gro_f20NOYZ59RWNTsCO9w',
  authDomain: 'chat-main-project.firebaseapp.com',
  projectId: 'chat-main-project',
  storageBucket: 'chat-main-project.firebasestorage.app',
  messagingSenderId: '3234886080',
  appId: '1:3234886080:web:1b07d9344638c23a539825',
};

export const useFirebase = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

/** Local dev-server ka base (sirf tab use hota hai jab Firebase na chale). */
export const API_BASE = '/api';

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

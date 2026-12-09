# 🔥 Firebase Setup

> **Ek line me:** config **seedha code me** hai — `src/lib/config.js` (dono apps me).
> **Koi `.env` file nahi**, koi Vercel env var nahi, koi script nahi.
> `npm run setup` → `npm run dev` → bas.

---

## ✅ Status (2026-11-28)

| Cheez | Result |
| --- | --- |
| Config kahan | `chat-page/src/lib/config.js` + `chat-manage-pannel/src/lib/config.js` |
| `.env` files | ❌ hata di gayi (system hi remove) |
| Project | **`chat-main-project`** |
| Build ke time config | ✅ hamesha bundle me (postcard — kuch bharne ki zaroorat nahi) |
| Vercel env vars | ❌ zaroorat nahi |
| Firestore read / write | ✅ (jab rules theek hon) |
| Anonymous login (user app) | ⚠️ **Console me ON karna hai** → [`FIREBASE-RULES.md`](./FIREBASE-RULES.md) |
| Admin login (Email/Password) | ✅ provider ON hai |

---

## Config kahan hai

`chat-page/src/lib/config.js` (aur wahi cheez admin app me):

```js
export const firebaseConfig = {
  apiKey: 'AIzaSyD64NeiCFCZ0Gro_f20NOYZ59RWNTsCO9w',
  authDomain: 'chat-main-project.firebaseapp.com',
  projectId: 'chat-main-project',
  storageBucket: 'chat-main-project.firebasestorage.app',
  messagingSenderId: '3234886080',
  appId: '1:3234886080:web:1b07d9344638c23a539825',
};
```

**Project badalna ho to:** dono apps ki `config.js` me ye 6 line badal do → dev server restart.
Bas. (Values: Firebase Console → Project settings → General → Your apps → Web app → Config.)

> Kyun code me rakhna theek hai? Firebase **web config secret nahi hoti** — `apiKey` browser me
> by design dikhta hai. Asli security **Firestore rules** se aati hai (`FIREBASE-RULES.md`).

---

## Kya kya hata diya

| Cheez | Status |
| --- | --- |
| `chat-page/.env`, `chat-manage-pannel/.env` | 🗑️ deleted |
| `.env.example` (dono) | 🗑️ deleted |
| `scripts/create-env.mjs`, `scripts/check-env.mjs` | 🗑️ deleted (`scripts/` folder bhi) |
| `npm run env`, `npm run env:create` | 🗑️ root commands se hata diye |
| `.gitignore` ke `.env` lines | 🗑️ hata diye |
| `import.meta.env` ka use | 🗑️ code me kahin nahi bacha |

Commands ab sirf itne hain:

```bash
npm run setup      # dependencies
npm run dev        # backend + user + admin
npm run build
npm run lint
npm run reset
```

---

## Chalane ka tarika

```bash
npm run setup
npm run dev
```

| App | URL | Kya dikhna chahiye |
| --- | --- | --- |
| User | <http://localhost:5173> | UID + problem popup (koi form nahi) |
| Admin | <http://localhost:5174> | Login page (Firebase email + password) |
| Backend | <http://localhost:4317/api/health> | `{"ok":true,...}` |

Admin login ke liye footer me **`Firebase connected`** dikhna chahiye. Detail:
[`ADMIN-LOGIN.md`](./ADMIN-LOGIN.md).

---

## Mode kaise tay hota hai

```
config.js me values hain? (hamesha hain)
   ↓ haan
start par Firestore se chhota test (health check, 5 sec timeout)
   ↓
   ├─ pass → ☁️ Firebase mode (footer: "Firebase connected")
   └─ fail → 🟡 Local mode (dev-server port 4317) + UI par reason
```

Fail hone par app crash **nahi** hoti — local mode me chal padti hai aur reason dikhati hai
(failure 3 minute cache hoti hai taaki boot fast rahe):

```
http://localhost:5173/?firebase=retry
http://localhost:5174/?firebase=retry
```

---

## Firestore database structure

| Cheez | Path |
| --- | --- |
| Chat | `chats/{chatId}` → `{ profile, createdAt, updatedAt, lastMessage, unread, blocked }` |
| Message | `chats/{chatId}/messages/{messageId}` |
| Bade attachment ke parts | `chats/{chatId}/messages/part_*` (chunked, `part: true`) |
| chatId format | `u_<uid>` (6 char UID) |

Realtime: `onSnapshot` — dono taraf ~1 second me update.

---

## Aam galtiyan

| Problem | Wajah | Fix |
| --- | --- | --- |
| Footer `Local mode · Firebase me Anonymous login ON nahi hai` | Anonymous sign-in off | Console → Authentication → Sign-in method → **Anonymous** ON |
| Footer `Local mode · Firestore rules block kar rahe hain` | Rules `request.auth != null` maangte hain, auth nahi hua | Anonymous ON (`FIREBASE-RULES.md`) |
| `403 PERMISSION_DENIED` | Rules galat / database nahi bana | [`FIREBASE-RULES.md`](./FIREBASE-RULES.md) |
| Admin login par `auth/operation-not-allowed` | Email/Password off | Authentication → **Email/Password** ON |
| Admin login par `Ye account allowed nahi hai` | UID allow-list me nahi | `chat-manage-pannel/src/lib/auth.js` → `ALLOWED_UIDS` |
| `Request failed (405)` | purana build / rewrite | [`FIX-405.md`](./FIX-405.md) |
| Bada PDF/photo na jaye | limit 6 MB per file | chhota file bhejo (ya Storage se link) |

---

## Vercel par deploy

Config code me hai, isliye **Vercel par kuch set karne ki zaroorat nahi**:

1. GitHub par push
2. Vercel → project → **Redeploy**
3. Site kholo → hard refresh (`Ctrl+Shift+R`)

Detail: [`DEPLOY-VERCEL.md`](./DEPLOY-VERCEL.md).

---

## Production se pehle — security

Config public hai, isliye **rules hi asli darwaza** hain. `FIREBASE-RULES.md` me rules diye hain
(`request.auth != null`). Aage jakar admin ke liye custom claim (`admin: true`) lagana best hai,
taaki user apna chat na badal sake.

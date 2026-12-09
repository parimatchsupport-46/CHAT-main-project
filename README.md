# Help Center — Chat (user app + admin panel)

Do **independent** apps, ek hi Firebase project par:

```
.
├─ chat-page/            ← USER app  (seedha chat — koi login/form nahi)
├─ chat-manage-pannel/   ← ADMIN app (saare users + reply + block/delete)
├─ dev-server/           ← local backend (sirf tab jab Firebase na chale)
├─ package.json          ← root commands (setup / dev / build / lint / reset)
└─ start-all.sh          ← teeno ek saath chalane wali script
```

| App | Local URL | Live |
| --- | --- | --- |
| User | <http://localhost:5173> | <https://chat-with-help-center.vercel.app> |
| Admin | <http://localhost:5174> | <https://chat-8740.vercel.app> |
| Backend (local) | <http://localhost:4317/api/health> | — |

---

## ⚡ Sirf 2 command me chalao

```bash
npm run setup     # pehli baar: dependencies install
npm run dev       # backend + user app + admin app, sab ek saath
```

Bas. **Koi `.env` file nahi**, koi env var nahi, koi script nahi — Firebase config seedha code me hai.

Baaki commands:

```bash
npm run dev -- --force   # port busy ho to purane process band karke start
npm run build            # dono apps ka production build (dist/)
npm run lint             # oxlint
npm run reset            # local demo data reset (sirf local mode)
```

---

## 📌 Abhi ka status

| Cheez | Status |
| --- | --- |
| Dono apps | ✅ Chal rahi hain — features complete |
| Build + lint | ✅ 0 errors |
| Firebase project | ✅ **`chat-app-91f68`** — Firestore live (read + write) |
| Anonymous login (user app) | ✅ ON |
| Email/Password login (admin) | ✅ ON |
| Firestore rules | ✅ `request.auth != null` |
| Config kahan | ✅ `src/lib/config.js` — **koi `.env` nahi** |
| Live test (naya project) | ✅ onboarding → chat → message → Firestore me save, **0 errors** |
| Vercel | 🟠 naya config push + **Redeploy** karna baaki |

---

# 🔥 Firebase

## Config kahan hai

Dono apps ki **`src/lib/config.js`** (line 11–16) — same values:

```js
export const firebaseConfig = {
  apiKey: 'AIzaSyC5dtORgk0VZyBYRU0k_QLsmxPkSEEePSw',
  authDomain: 'chat-app-91f68.firebaseapp.com',
  projectId: 'chat-app-91f68',
  storageBucket: 'chat-app-91f68.firebasestorage.app',
  messagingSenderId: '641346973987',
  appId: '1:641346973987:web:d17b590d6f0b5b97405c96',
};
```

> Firebase **web config secret nahi hoti** — browser me by design dikhti hai. Asli security
> Firestore rules se aati hai. Isliye ise code me rakhna safe hai.

## Firestore structure

| Cheez | Path |
| --- | --- |
| Chat | `chats/{chatId}` → `{ profile, createdAt, updatedAt, lastMessage, unread, blocked }` |
| Message | `chats/{chatId}/messages/{messageId}` |
| Bade attachment ke parts | `chats/{chatId}/messages/part_*` (chunked) |
| chatId | `u_<uid>` (6 char UID) |
| Realtime | `onSnapshot` — dono taraf ~1 sec me update |
| Attachment limit | **6 MB per file** (chhote inline, bade chunks me) |

## Cloud vs local mode

```
config.js me values hain (hamesha hain)
   ↓ start par 5 sec ka health check
   ├─ pass → ☁️ Firebase mode   (admin footer: "Firebase connected")
   └─ fail → 🟡 Local mode      (dev-server port 4317) + UI par reason
```

Fail hone par app **crash nahi** hoti — local mode me chal padti hai. Failure 3 minute cache
hoti hai (fast boot ke liye). Turant retry:

```
http://localhost:5173/?firebase=retry
http://localhost:5174/?firebase=retry
```

## 🔄 Naya Firebase project lagana (purana remove karke)

**Sirf 3 files badalni hain:**

| # | File | Line | Kya |
| --- | --- | --- | --- |
| 1 | `chat-page/src/lib/config.js` | 11–16 | 6 values replace |
| 2 | `chat-manage-pannel/src/lib/config.js` | 11–16 | wahi 6 values |
| 3 | `chat-manage-pannel/src/lib/auth.js` | 21 | `ALLOWED_UIDS` me naya UID |

**Plus console me (naye project par):**

1. **Authentication → Get started** → **Anonymous** → Enable *(user app)*
2. **Email/Password** → Enable *(admin login)*
3. **Users → Add user** → email + password *(UID yahan milega)*
4. **Firestore Database → Create database** → `asia-south1`
5. **Firestore Rules** → neeche wali rules paste → **Publish**

⚠️ **UID naye project me naya hota hai** — chahe email/password same rakho. UID na badla to
admin login par *"Ye account admin panel ke liye allowed nahi hai"* aayega.

Purana project delete karna optional hai — code se config hata dene ke baad wo use hi nahi hota.

## Firestore rules (paste as-is)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /chats/{chatId} {
      allow read, write: if request.auth != null;
      match /messages/{messageId} {
        allow read, write: if request.auth != null;
      }
    }
  }
}
```

> Rules band hone par har read/write **403 PERMISSION_DENIED** deta hai aur app local mode me
> chali jati hai. Production se pehle isse aur tight karna: user ko sirf apna chat, admin ko
> custom claim (`admin: true`) se sab.

---

# 🔐 Admin login

Ek baar login, phir session yaad rehta hai (refresh / tab band karne par dobara nahi maangta).

| Cheez | Value |
| --- | --- |
| Panel | <http://localhost:5174> |
| Email / password | wahi jo Firebase Authentication → Users me hai |
| Allowed UID | `chat-manage-pannel/src/lib/auth.js` → `ALLOWED_UIDS` |

```js
export const ALLOWED_UIDS = ['aapka-firebase-uid'];
```

**Kaam kaise karta hai:**

```
app khulta hai
   ↓ session check (Firebase saved session)
   ├─ login hai + UID allowed   → seedha Inbox     ✅ dobara login nahi
   ├─ login nahi                → Login page
   └─ login hai par UID allowed nahi → sign out + "Ye account allowed nahi hai"
```

- **Logout** — inbox ke top-right **⋯** menu se, ya kisi chat ke info sheet se
- **Demo login** (`admin@helpcenter.app` / `helpcenter`) — **sirf localhost** par, jab Firebase
  na jude. Public site par ye box kabhi nahi dikhta; wahan saaf warning aati hai
- Firebase me Email/Password ON na ho to error: *"Email/Password login ON nahi hai"*

---

# 📨 Telegram notifications

Har **naya user** aur us user ka **har message** seedha aapke Telegram channel me
aa jata hai — images, PDF aur baaki files bhi as-it-is bhej di jaati hain.

## Setup (5 step)

1. Telegram me **@BotFather** kholo → `/newbot` → naam + username do → **bot token** copy karo
   (`123456789:AAH...` jaisa).
2. Apna **channel** (ya group) banao → **Channel settings → Administrators → Add Admin**
   me apne bot ko add karo, aur **Post Messages** ka permission do.
   *(Bot channel ka admin nahi hoga to "chat not found" / "not enough rights" error aayega.)*
3. Channel ka **chat id** lo:
   - Public channel → `@channelname` (jaise `@helpcenter_updates`)
   - Private channel → numeric id (`-1001234567890`)
4. Admin panel kholo → upar **⋯ menu → Settings** → **Bot token** + **Chat id** paste karo.
5. **Save** dabao → **Send test** dabao. Telegram par test message aa gaya = ho gaya ✅

## Kya-kya jaata hai

| Event | Channel me |
|---|---|
| Naya user | 🆕 naam, user ID, email, time |
| User ka message | 💬 poora text + user ka naam/ID |
| Support ka reply | 🛠 poora text |
| Image | photo (caption me file + user) |
| PDF / file | document (caption me file + user) |

Teen toggle Settings page me hain: **New user notification**, **Message notification**,
**Send photos & files**.

## Kahan save hota hai

- Firebase mode → Firestore `settings/app` doc ka `telegram` field (saare device par same)
- Local mode → `dev-server/.data/db.json` ka `settings`
- Browser me backup copy: `localStorage → helpcenter.telegram.v1`

## Agar save karte waqt error aaye

| Error | Matlab | Fix |
|---|---|---|
| **Request failed (404)** | Purana dev-server chal raha hai (`/api/settings` route hi nahi) | Server restart karo: `npm run dev-server`. Ya phir ignore karo — settings **browser me save ho jaati hain**, notifications chalengi |
| **Request failed (405)** | Vercel par static hosting, backend nahi | Firebase mode me settings Firestore me jaati hain — koi dikkat nahi |
| **Unauthorized** | Bot token galat / delete ho gaya | @BotFather se token dobara copy karo |
| **chat not found** | Chat id galat, ya bot channel me add nahi | Bot ko channel ka **admin** banao |
| **not enough rights** | Bot admin hai par "Post Messages" permission nahi | Channel → Administrators → bot → Post Messages ✅ |

> Settings 2 jagah save hoti hain: pehle **browser** (hamesha), phir **cloud**
> (`settings/app`). Cloud fail ho to bhi notification kaam karti hai.

## Dhyaan rakho

- Bot token sirf admin panel me daalna hai — code me hardcode nahi hota.
- Duplicate nahi jaata: bheji hui notification ki id yaad rehti hai
  (`localStorage → helpcenter.telegram.seen.v1`), isliye reload par purane messages
  dobara nahi aate.
- Bahut zyada messages ek saath aayein to Telegram thoda rate-limit karta hai —
  sender khud gap rakhta hai, koi setting nahi chahiye.

# 🧩 Features

**chat-page (user)**
- **Koi login/profile form nahi** — khulte hi onboarding shuru
- **Step 1 — popup:** auto **User ID** (jaise `6AZS5U`) + problem chuno (Deposit / Withdrawal /
  Account / Bonus / Other)
- Problem chunte hi message jata hai: `User ID: …` + `Problem: …`, phir welcome:
  *"Welcome to Parimatch Help Center / How can I help you today?"*
- **Step 2 — popup:** language chuno (English 🇬🇧 / हिन्दी 🇮🇳) → wo bhi message ban kar jati hai
- Uske baad: *"Thanks for choosing your preferred language…"*
- UID + language `localStorage` me — reload par popup dobara nahi
- Chat: reply, edit/delete, copy, image + PDF, lightbox, ticks, smooth send animation
- Info sheet: **Start a new chat** (nayi UID + naya chat)

**chat-manage-pannel (admin)**
- Login zaroori (Firebase email + password)
- Inbox: saare users — naam, last message, time, unread badge, search, All/Unread filter
- Reply, edit/delete apni message, image/PDF, user details copy
- Chat kholte hi unread clear + read receipts (✓✓)
- **Block / Unblock** — inbox row ke ⊘ button se ya chat info sheet se
  (blocked user ka message 403, user app me banner)
- **Delete user** — inbox row ke 🗑 se ya info sheet se (confirm dialog)

**Brand:** Help Center · **Support agent:** Rahul Sharma (`public/support-agent.png`)

---

# 🚀 Vercel deploy

Har app ka apna project (Root Directory alag), dono me `vercel.json` pehle se hai:

| Project | Root Directory | Framework |
| --- | --- | --- |
| User | `chat-page` | Vite |
| Admin | `chat-manage-pannel` | Vite |

1. GitHub par push (config code me hai — **koi env var nahi chahiye**)
2. Vercel → **Deployments** → **⋯** → **Redeploy**
3. Site kholo → hard refresh (`Ctrl+Shift+R`)

Purane `VITE_FIREBASE_*` env vars pade hain to delete kar sakte ho — app unhe padhti hi nahi.

> **`Request failed (405)` aaye?** Matlab deployment purana build serve kar raha hai, ya
> `/api` rewrite me phans gaya. `vercel.json` me rewrite
> `{ "source": "/((?!api/).*)", "destination": "/index.html" }` hona chahiye — aur config
> code me hona chahiye (`.env` par depend nahi). Ab dono theek hain; sirf **Redeploy** karna hai.
> Network tab me `chats` request `firestore.googleapis.com` par jaye = sahi build.

---

# 🛠 Aam galtiyan

| Problem | Wajah | Fix |
| --- | --- | --- |
| Footer `Local mode · Anonymous login ON nahi hai` | Anonymous off | Authentication → **Anonymous** ON |
| Footer `Local mode · Firestore rules block kar rahe hain` | rules `auth != null` maangte hain | rules paste (upar) |
| `403 PERMISSION_DENIED` | rules band / database nahi bana | Firestore create + rules |
| Admin login `auth/operation-not-allowed` | Email/Password off | Authentication → **Email/Password** ON |
| Admin login `Ye account allowed nahi hai` | UID allow-list me nahi | `auth.js` → `ALLOWED_UIDS` |
| `Request failed (405)` | purana build | Redeploy + hard refresh |
| Port busy | purana vite chal raha | `npm run dev -- --force` |
| Bada PDF/photo na jaye | 6 MB per file limit | chhota file bhejo |

---

# 📦 Zip / GitHub

`help-center-chat.zip` me **poora source** hai (`node_modules`/`dist` ke bina).

| Cheez | Size | GitHub par? |
| --- | --- | --- |
| `node_modules/` (har app) | ~225 MB | ❌ |
| `dist/` | ~1.2 MB | ❌ (`npm run build`) |
| `preview/*.png` | ~470 KB | 🟡 optional |
| Source + config | ~1.7 MB | ✅ |

```bash
unzip help-center-chat.zip && cd help-center-chat
npm run setup && npm run dev
```

Galti se `node_modules` push ho gaya:

```bash
git rm -r --cached chat-page/node_modules chat-manage-pannel/node_modules
git rm -r --cached chat-page/dist chat-manage-pannel/dist
git commit -m "chore: drop node_modules/dist" && git push
```

`.gitignore` me `node_modules/`, `dist/`, `.data/`, `*.log` hain.

Screenshots: `chat-page/preview/{onboarding,chat}.png` ·
`chat-manage-pannel/preview/{login,inbox,chat}.png`

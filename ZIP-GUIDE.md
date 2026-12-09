# Help Center — Chat App (Zip Guide)

Ye zip me poora **source code** hai. `node_modules` aur `dist` jaan bujh kar nahi daale
(hawa me 450MB+ ho jaata) — `npm run setup` se wapas aa jaate hain.

## Zip me kya hai

```
help-center-chat/
├─ chat-page/            ← USER app (seedha chat — koi login form nahi)
├─ chat-manage-pannel/   ← ADMIN app (saare users + reply)
├─ dev-server/           ← local backend (Firebase na ho to ye chalta hai)
├─ package.json          ← root commands
├─ start-all.sh          ← teeno ek saath chalane wali script
├─ README.md             ← poori detail
├─ FIREBASE-SETUP.md     ← cloud mode setup
├─ ADMIN-LOGIN.md        ← admin login setup (ek baar)
├─ FIX-405.md            ← Vercel par 405 error ka fix
├─ FIREBASE-RULES.md     ← naye project me kya ON karna hai (2 switch)
├─ SWITCH-FIREBASE-PROJECT.md ← project badalne ki step-by-step list (kaunsi files)
├─ FIREBASE-VERIFY.md    ← verify report (asli test results)
└─ DEPLOY-VERCEL.md      ← deploy guide
```

## Chalane ka tarika (3 commands)

Node.js 18+ chahiye.

```bash
unzip help-center-chat.zip
cd help-center-chat

npm run setup     # dono apps ki dependencies install (ek hi baar)
npm run dev       # backend + user app + admin app, sab ek saath
```

Phir browser me kholo:

| App | URL |
| --- | --- |
| **User chat** | http://localhost:5173 |
| **Admin panel** | http://localhost:5174 |
| Backend API | http://localhost:4317/api/health |

Test karne ke liye **2 alag browser windows** use karo (ek hi browser ke 2 tabs me
localStorage share hota hai).

## Kya kya set hai

- **Brand name:** Help Center
- **Support agent:** Rahul Sharma · Help Center · Support
- **Support avatar:** `public/support-agent.png` (chat header, favicon — sab jagah)
- **Mode:** Firebase config **seedha code me** hai (`src/lib/config.js`) → app seedha **Firebase cloud
  mode** me chalti hai. Koi `.env` file nahi, koi env var nahi. Firebase na chale to app khud
  local mode (dev-server, port 4317) me shift ho jati hai
- **Admin panel me login hai** — Firebase email+password, ek baar login ke baad session yaad
  rehta hai; UID allow-list se sirf aapka account andar aata hai (`ADMIN-LOGIN.md`)
- **User app me koi login/form nahi** — khulte hi ye flow chalta hai:
  1. **Popup:** auto User ID (jaise `1D54TD`) + problem chuno
  2. Chat me `User ID` + `Problem` jata hai, phir welcome message aata hai
  3. **Popup:** language chuno (English / हिन्दी) → wo bhi message ban kar jati hai
  4. Support ka message: "Thanks for choosing your preferred language…"
- UID aur language save rehti hain — reload par popup dobara nahi aate

**Admin panel se:**
- **Block / Unblock** — inbox row ke ⊘ button se ya chat ke info sheet se
- **Delete user** — inbox row ke 🗑 button se ya chat ke info sheet se (confirm ke saath)
- Demo data: admin inbox me pehle se 2 users (Aarav Mehta, Priya Nair)

## Firebase cloud mode

Project `chat-app-91f68` — config **code me** hai (`src/lib/config.js`), **kuch karna nahi**.
Koi `.env` file nahi, koi env var nahi.

Project badalna ho to dono apps ki `src/lib/config.js` me ye 6 line badal do:

```js
export const firebaseConfig = {
  apiKey: '...',
  authDomain: '...',
  projectId: '...',
  storageBucket: '...',
  messagingSenderId: '...',
  appId: '...',
};
```

Detail: `FIREBASE-SETUP.md` · asli test results: `FIREBASE-VERIFY.md`

## Baaki commands

```bash
npm run build            # dono apps ka production build (dist/)
npm run lint             # oxlint
npm run reset            # local demo data reset
npm run dev -- --force   # purane process band karke fresh start
```

## Port busy ho to

```bash
npm run dev -- --force
```

## Data kahan save hota hai (local mode)

`dev-server/.data/db.json` — isse delete karne par fresh demo data aa jaata hai.

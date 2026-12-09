# Help Center — Chat App (Zip Guide)

Ye zip me poora **source code** hai. `node_modules` aur `dist` jaan bujh kar nahi daale
(hawa me 450MB+ ho jaata) — `npm run setup` se wapas aa jaate hain.

## Zip me kya hai

```
help-center-chat/
├─ chat-page/            ← USER app (seedha chat — koi login form nahi)
├─ chat-manage-pannel/   ← ADMIN app (saare users + reply)
├─ dev-server/           ← local backend (Firebase na ho to ye chalta hai)
├─ scripts/              ← env helpers
├─ package.json          ← root commands
├─ start-all.sh          ← teeno ek saath chalane wali script
├─ README.md             ← poori detail
├─ FIREBASE-SETUP.md     ← cloud mode setup
├─ ADMIN-LOGIN.md        ← admin login setup (ek baar)
├─ FIX-405.md            ← Vercel par 405 error ka fix
├─ FIREBASE-RULES.md     ← naye project me kya ON karna hai (2 switch)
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
- **Mode:** zip me **dono `.env` files pehle se bhari hui hain** → app seedha **Firebase cloud mode**
  me chalti hai. `.env` hata do to app khud local mode (dev-server, port 4317) me shift ho jati hai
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

Project `chat-main-project` — zip me config pehle se hai, **kuch karna nahi**:

```bash
npm run env             # ⇒ mode : FIREBASE  (verify)
npm run env:create      # (sirf tab) .env dobara banana ho to
```

Ya manually dono apps ke folder me `.env` banao (values same rakhna):

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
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

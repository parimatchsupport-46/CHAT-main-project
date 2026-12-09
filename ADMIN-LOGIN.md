# 🔐 Admin Login — setup (ek baar)

Admin panel ab **login ke bina khulta nahi**. Login ek baar karna hai — session browser me
yaad rehta hai, refresh/band karne par dobara nahi maangta.

Sirf aapka Firebase user andar aa sakta hai (UID allow-list).

---

## ⚠️ Pehle ye ON karo (1 minute) — warna login kaam nahi karega

Abhi Firebase me **Email/Password login band** hai. Login karte waqt app ye error degi:

> *Firebase me Email/Password login ON nahi hai (Console → Authentication → Sign-in method)*

Fix:

1. <https://console.firebase.google.com> → project **`chat-app-91f68`**
2. Left menu → **Build → Authentication**
3. Pehli baar hai to **Get started** dabao
4. **Sign-in method** tab → list me **Email/Password** → click
5. **Enable** toggle ON karo → **Save**

Bas. Ab login chalega.

---

## Login details

| Cheez | Value |
| --- | --- |
| Panel | <http://localhost:5174> |
| Email | *(wo email jisse Firebase user banaya hai)* |
| Password | *(wahi password)* |
| Allowed UID | `DbinsAd4VQZJjvCOjjIUy7mPhmi2` |

UID kahan se aaya: Firebase Console → **Authentication → Users** → **UID** column.

Kisi aur UID ko allow karna ho to `chat-manage-pannel/src/lib/auth.js` me badlo:

```js
export const ALLOWED_UIDS = [
  'DbinsAd4VQZJjvCOjjIUy7mPhmi2',
  // 'naya-uid-yahan',
];
```

---

## Kaam kaise karta hai

```
app khulta hai
   ↓
session check (Firebase saved session)
   ↓
   ├─ login hai + UID allowed  → seedha Inbox        ✅ dobara login nahi
   ├─ login nahi               → Login page
   └─ login hai par UID allowed nahi → sign out + "Ye account allowed nahi hai"
```

- **Ek baar login, baar baar nahi** — Firebase apna session `localStorage` me khud rakhta hai.
  Refresh, tab band, browser restart — login bana rehta hai.
- **Logout** — inbox ke top-right **⋯** button se, ya kisi chat ke info sheet me.
  Logout ke baad wapas Login page aata hai.
- **Allow-list** — email/password sahi hone ke baad bhi UID check hota hai. Dusre account se
  login karne ki koshish → turant sign out + error message.

---

## Local mode (Firebase off) me

**Sirf developer ki machine par** (localhost) — jab Firebase connect na ho, login page par ek
**demo login** box dikhta hai:

```
admin@helpcenter.app  ·  helpcenter
```

"Use demo login" dabao → seedha bhar jata hai.

> ⚠️ **Public site par ye box kabhi nahi dikhta.** Demo login sirf `localhost` / `127.0.0.1` par
> chalta hai. Vercel par Firebase na jude to uski jagah saaf warning aati hai:
> *"Firebase connect nahi hua — Firestore rules block kar rahe hain."* — aur wahan sirf asli
> Firebase email/password se login hota hai.

---

## Kya-kya files chhui gayi

| File | Kaam |
| --- | --- |
| `src/lib/auth.js` | **naya** — session check, login, logout, allow-list, error messages |
| `src/pages/AdminLoginPage.jsx` | **naya** — login screen (email + password + show/hide) |
| `src/App.jsx` | auth gate: splash → login → inbox/chat |
| `src/pages/AdminInboxPage.jsx` | header me admin email, ⋯ menu me **Log out** |
| `src/pages/AdminChatPage.jsx` | info sheet me **Log out** |
| `src/styles/global.css` | login screen ki styling |

---

## Verified (2026-11-28)

| Test | Result |
| --- | --- |
| Bina login → panel khulta hai? | ❌ nahi — Login page aata hai ✅ |
| Galat password | ✅ error message (Firebase ka sahi reason) |
| Sahi login → Inbox | ✅ |
| **Refresh ke baad** | ✅ dobara login nahi maanga |
| **Naya tab** (same browser) | ✅ seedha Inbox |
| Logout | ✅ Login page wapas |
| Logout ke baad refresh | ✅ logged out hi raha |
| Console / page errors | **0** |

> Firebase mode ka live login tab verify hoga jab Email/Password provider ON ho jayega
> (upar wala 1-minute step). Uske pehle app sahi error dikha rahi hai — crash nahi hoti.

---

## Vercel par bhi chalega?

Haan — bilkul same, kyunki login Firebase Auth se hota hai (koi alag backend nahi chahiye).
Vercel par bas env vars + **Redeploy** (dekho: [`FIREBASE-SETUP.md` §6](./FIREBASE-SETUP.md)).

---

## Aage (production se pehle) — important

Login admin panel ko chhupa deta hai, **par Firestore rules abhi bhi khuli hain**
(`allow read, write: if true`). Matlab jo bhi API key se seedha Firestore ko call kare, wo data
padh/likh sakta hai. Production se pehle:

```rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /chats/{chatId} {
      // user app (anonymous) ke liye: sirf apna chat
      allow read, write: if request.auth != null;
      match /messages/{messageId} {
        allow read, write: if request.auth != null;
      }
    }
  }
}
```

Aur admin ke liye custom claim (`admin: true`) — tab admin ko sab allowed, user ko sirf apna.
Ye agla step hai; bolo to bana dun.

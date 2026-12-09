# 🔐 Firebase project — rules + switches (naye project ke liye)

Project: **`chat-app-91f68`**

Ab yahan sab set hai. Ye doc un logon ke liye hai jo **naya project** banate hain — ya jab
rules galti se band ho jayein.

---

## 📊 Abhi ka status — sab ready hai ✅ (seedha Firebase se test kiya)

| Test | Result |
| --- | --- |
| Anonymous sign-in | ✅ ON (token mil raha hai) |
| Email/Password sign-in | ✅ ON (admin login ke liye) |
| Firestore read — anonymous token ke saath | ✅ **200** |
| Firestore write | ✅ chal raha hai (app ka data save hua) |
| App ka live test | ✅ Firebase mode, **0 errors** |

Matlab: **console me kuch karne ki zaroorat nahi.** `npm run dev` karo, bas.

> Agar poori tarah naya project banaoge (ya rules galti se reset ho jaye) to neeche wale
> steps wahi hain jo ek naye project me karne padte hain.

---

# Step 1 (sirf naye project me) — Anonymous login ON karo

<https://console.firebase.google.com> → project **chat-app-91f68**

1. Left menu → **Security → Authentication**
2. Pehli baar hai to **Get started** dabao
3. **Sign-in method** tab → list me **Anonymous** → click
4. **Enable** toggle ON karo → **Save**

> Ye user app ke liye hai — background me chalta hai, user ko koi login screen nahi dikhti.

# Step 2 (sirf naye project me) — Email/Password ON karo

Wahi page (Authentication → **Sign-in method**) →

1. **Email/Password** → click
2. **Enable** → **Save**

> Ye admin panel ka login hai (`ADMIN-LOGIN.md`).

# Step 3 — Admin user ka UID daalo

1. Authentication → **Users** tab
2. Aapka admin account dhundo → **UID** column copy karo
   (jaise `DbinsAd4VQZJjvCOjjIUy7mPhmi2` — purane project wala)
3. `chat-manage-pannel/src/lib/auth.js` me daalo:

```js
export const ALLOWED_UIDS = [
  'yahan-uid-paste-karo',
];
```

> **Zaroori:** naye project me user ka UID **naya** hoga, chahe email/password same rahe.
> Purana UID (`DbinsAd4VQZJjvCOjjIUy7mPhmi2`) sirf purane project ka tha.

# Step 4 — Firestore rules ⬅️ **sabse zaroori**

Firestore Database → **Rules** tab:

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

> **Ye rules** — sirf signed-in users ko allow karte hain (user app anonymous hai, admin email se
> hai). Isse bina login koi data padh/likh nahi sakta.
>
> Firestore database hi nahi bana? → **Build → Firestore Database → Create database**
> → location `asia-south1` → **Start in test mode** → Create (baad me upar wale rules paste karo).

---

## Verify — sab set hai ya nahi

```bash
npm run dev
```

| Kahan dekho | Sahi hone par |
| --- | --- |
| Admin footer | **`Firebase connected`** (hara cloud icon) |
| User app | popup → problem → language → chat, koi error nahi |
| User app ka console | koi 403 / `auth/...` error nahi |
| Firestore console → Data | `chats` collection me documents |

Turant check (cache clear): `http://localhost:5173/?firebase=retry`

Agar footer me **`Local mode`** dikhe, to reason wahi ke wahi likha hoga:

| Reason | Fix |
| --- | --- |
| `Firebase me Anonymous login ON nahi hai` | Step 1 |
| `Firestream rules block kar rahe hain` | Step 4 |
| `Firestore database enable nahi hai` | Firestore Database banao |

---

## Kya-kya code me badla (naye project ke liye)

| File | Kya |
| --- | --- |
| `chat-page/src/lib/config.js` | naya project config (fallback) |
| `chat-manage-pannel/src/lib/config.js` | wahi |
| dono `src/lib/config.js` | naya project config (6 line, hardcoded) |
| `chat-page/src/lib/firebaseAuth.js` | **naya** — anonymous session (sirf user app) |
| `chat-manage-pannel/src/lib/firebaseAuth.js` | **naya** — wahi (admin app bhi) |
| dono `firebaseApi.js` | har call se pehle `ensureAuth()` |
| dono `api.js` | auth errors ka saaf reason (mode banner me) |

---

## Ek chhoti si baat — admin app

Admin app me **email/password login** hai, isliye wahan Firestore calls admin ke account se
jatin hain (`request.auth != null` ✅). Admin app ke `firebaseApi.js` me `ensureAuth()` bhi
rakha hai — wo sirf tab kaam karta hai jab koi login na ho (safety net). Login ke baad
`ensureAuth` ka kuch asar nahi hota, kyunki session pehle se maujood hai.

# ✅ Firebase — verify report (2026-11-28)

Ye file batati hai ki Firebase setup **actually kaam kar raha hai** — sirf "settings me
daal diya" nahi, balki asli Firestore par padh-likh kar test kiya gaya hai.

Project: **`chat-main-project`**

---

## 1. Config kahan hai

| File | Status |
| --- | --- |
| `chat-page/.env` | ✅ 6 keys bhari hui |
| `chat-manage-pannel/.env` | ✅ same 6 keys (dono files identical) |
| `chat-page/.env.example` | ✅ template (khaali naam, git me jayega) |
| `chat-manage-pannel/.env.example` | ✅ template |

```bash
npm run env        # ⇒ mode : FIREBASE
```

---

## 2. Firestore — seedha REST se test (bina app ke)

| Test | Command ka asar | HTTP | Natija |
| --- | --- | --- | --- |
| Collection padhna | `GET /documents/chats` | `200` | ✅ documents aa rahe hain |
| Naya doc likhna | `PATCH .../chats/_selftest` | `200` | ✅ |
| Wapas padhna | `GET .../chats/_selftest` | `200` | ✅ likha hua wapas mila |
| Delete | `DELETE .../chats/_selftest` | `200` | ✅ saaf |
| Storage bucket | `GET firebasestorage.../o` | `404` | ⚪ **Koi problem nahi** — app Storage use hi nahi karti |

> **Storage par note:** attachments `firebase/storage` se nahi jate. App unhe **Firestore me
> `dataUrl` / chunk docs** ke roop me bhejti hai (`INLINE_ATTACHMENT_LIMIT = 600 KB`,
> `CHUNK_CHARS = 300 KB`). Isliye bucket 404 hona koi dikkat nahi — bucket ki zarurat hi nahi.
> (`storageBucket` key sirf `firebaseConfig` complete rakhne ke liye hai.)

---

## 3. Browser me end-to-end (asli app, asli Firestore)

### User app (`localhost:5173`)

| Step | Expected | Result |
| --- | --- | --- |
| App khulta hai | UID popup (6 char) + problem list | ✅ UID `1CJ2KS` |
| Problem chuna → Continue | `User ID: …` + `Problem: …` message jata hai | ✅ |
| Uske baad | `Welcome to Parimatch Help Center / How can I help you today?` | ✅ |
| Language chuni → Continue | `Language: English` + thanks message | ✅ |
| Text bhejna | message Firestore me save | ✅ |
| Console / page errors | 0 | ✅ **0** |

### Admin app (`localhost:5174`)

| Step | Expected | Result |
| --- | --- | --- |
| Footer | `Firebase connected` | ✅ |
| Inbox | user dikhe (Firestore se) | ✅ 5 rows |
| Chat kholna | messages load | ✅ 5 messages |
| Admin reply | user ke chat me save | ✅ |
| Info sheet | View profile / Block / Delete | ✅ 3 actions |
| **Block this user** → confirm | composer ki jagah banner | ✅ `This user is blocked — unblock karke reply bhejo.` |
| Firestore me check | `blocked: true` | ✅ |

---

## 4. Ek bug jo yahin pakda gaya (aur fix ho gaya)

**Problem:** naya chat banate waqt Firebase adapter ek purana auto-welcome message daal deta tha:

```
"Hi User! Welcome to Help Center 👋 Main Rahul hoon, Help Center support team se. Apni query batao…"
```

Ye galat tha — kyunki:

- onboarding ka poora control **user app** ke paas hai (UID → problem → welcome → language)
- is message me **emoji** the, jo aapne pehle hata diye the
- message order bigad raha tha (welcome problem-message se **pehle** aa raha tha)

**Fix:** `chat-page/src/lib/firebaseApi.js` aur `chat-manage-pannel/src/lib/firebaseApi.js` me
`upsertChat()` ab chat sirf **khaali** banata hai (`lastMessage: null`) — koi message nahi bhejta.
Local backend pehle se aisa hi karta tha; ab dono modes ka behaviour **same** hai.

Verify ke baad messages ka order:

```
User ID: 1CJ2KS
Problem: Deposit problem
Welcome to Parimatch Help Center
How can I help you today?
Language: English
Thanks for choosing your preferred language. Please tell me about your problem.
```

---

## 5. Test data safai

Test ke dauraan bane users Firestore se delete kar diye gaye:

| Kya | Result |
| --- | --- |
| Test chat `u_63`, `u_12` + unke messages | ✅ delete (`200`) |
| Bache hue chats | 4 purane test chats (`u_23`, `u_342`, `u_5`, `u_9`) |

---

## 6. Ab bacha kya hai

| Kaam | Kahan | Priority |
| --- | --- | --- |
| Admin Vercel project **Redeploy** | `chat-main-project-wtke` (env vars pehle se hain) | 🔴 abhi |
| User Vercel project me 6 vars + Redeploy | `chat-main-project-7q2g` — confirm karo | 🟠 baad me |
| Production se pehle Firebase Auth + per-user rules | Firestore → Rules | 🟡 zaroori (abhi test rules hain) |

Vercel steps: **[`FIREBASE-SETUP.md` §6](./FIREBASE-SETUP.md)**.

---

## 7. Dobara verify karna ho to (30 second)

```bash
# 1) config check
npm run env                     # ⇒ mode : FIREBASE

# 2) servers
npm run dev

# 3) browser
#    user  → http://localhost:5173   (UID popup aana chahiye)
#    admin → http://localhost:5174   (footer: Firebase connected)
```

Firestore console me data dekhna ho: <https://console.firebase.google.com> → project
`chat-main-project` → **Firestore Database** → `chats` collection.

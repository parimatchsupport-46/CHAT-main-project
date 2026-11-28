import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import {
  BRAND,
  ONBOARD_KEY,
  PROFILE_KEY,
  UID_KEY,
  labelOfLanguage,
  labelOfProblem,
} from '../data/constants.js';
import { isUid, makeUid } from '../lib/uid.js';

/**
 * USER APP — koi profile form nahi.
 *
 * Flow:
 *   1. App khulte hi ek auto UID banti hai (jaise `1D54TD`) — popup me dikhti hai.
 *   2. User problem chunta hai → chat banti hai → UID + problem ka message jata hai.
 *   3. Welcome message aata hai (support ki taraf se).
 *   4. Language chunni hoti hai → wo bhi message ban kar jati hai.
 *   5. Uske baad dusra support message: "Thanks for choosing... tell me about your problem".
 */

const CHAT_KEY = 'helpcenter.guest.chat.v1';

/* ------------------------------- storage ---------------------------------- */

const readKey = (key) => {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

const writeKey = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
};

const removeKey = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

const readOnboard = () => {
  try {
    const raw = localStorage.getItem(ONBOARD_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** purane profile-form wale session se chatId (migration ke liye). */
const legacyChatId = () => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return '';
    return JSON.parse(raw)?.chatId || '';
  } catch {
    return '';
  }
};

/* ------------------------------ messages ---------------------------------- */

/** Popup se chuni hui problem ka message. */
const problemMessage = (uid, problemId) => ({
  from: 'user',
  text: `User ID: ${uid}\nProblem: ${labelOfProblem(problemId)}`,
  attachments: [],
  replyTo: null,
});

/** Language chunne ke baad ka message. */
const languageMessage = (langId) => ({
  from: 'user',
  text: `Language: ${labelOfLanguage(langId)}`,
  attachments: [],
  replyTo: null,
});

/** Support ka welcome message (2 line, simple). */
const welcomeMessage = () => ({
  from: 'support',
  text: `Welcome to ${BRAND.fullName}\nHow can I help you today?`,
  attachments: [],
  replyTo: null,
});

/** Language chunne ke baad support ka dusra message. */
const afterLanguageMessage = () => ({
  from: 'support',
  text: 'Thanks for choosing your preferred language. Please tell me about your problem.',
  attachments: [],
  replyTo: null,
});

/* -------------------------------- hook ------------------------------------ */

export function useGuestSession() {
  const [uid, setUid] = useState(() => readKey(UID_KEY));
  const [session, setSession] = useState(null); // { chatId, profile }
  const [step, setStep] = useState('loading'); // loading | problem | chat | language | error
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const busyRef = useRef(false);

  /* 1) start — UID banao (agar nahi hai) aur onboarding step tay karo */
  useEffect(() => {
    let alive = true;
    if (busyRef.current) return undefined;
    busyRef.current = true;
    setError(null);

    const run = async () => {
      try {
        // UID — ek baar banti hai, phir device par fix rehti hai
        let myUid = readKey(UID_KEY);
        if (!isUid(myUid)) {
          myUid = makeUid();
          writeKey(UID_KEY, myUid);
        }
        if (!alive) return;
        setUid(myUid);

        const saved = readOnboard();
        const savedChatId = readKey(CHAT_KEY) || legacyChatId();

        // purana chat hai? seedha chat mode (dobara popup nahi)
        if (saved?.problem && savedChatId) {
          try {
            const chat = await api.getChat(savedChatId);
            if (alive && chat?.id) {
              setSession({ chatId: chat.id, profile: chat.profile || {} });
              setStep(saved.language ? 'chat' : 'language');
              return;
            }
          } catch {
            /* chat delete ho gayi — naya banayenge */
          }
        }

        if (!alive) return;
        setStep('problem');
      } catch (err) {
        if (!alive) return;
        setError(err);
        setStep('error');
      } finally {
        busyRef.current = false;
      }
    };

    run();
    return () => {
      alive = false;
      busyRef.current = false;
    };
  }, [attempt]);

  /* 2) problem chuni → chat banao → UID + problem message → welcome */
  const chooseProblem = useCallback(
    async (problemId) => {
      setBusy(true);
      setError(null);
      try {
        const myUid = uid || readKey(UID_KEY);
        const chat = await api.upsertChat({ name: `User ${myUid}`, mobile: myUid, email: '' });
        writeKey(CHAT_KEY, chat.id);
        writeKey(
          ONBOARD_KEY,
          JSON.stringify({ uid: myUid, problem: problemId, language: '', at: Date.now() }),
        );

        await api.sendMessages(chat.id, [problemMessage(myUid, problemId), welcomeMessage()]);

        setSession({ chatId: chat.id, profile: chat.profile || {} });
        setStep('language');
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    },
    [uid],
  );

  /* 3) language chuni → language message + "tell me about your problem" */
  const chooseLanguage = useCallback(
    async (langId) => {
      setBusy(true);
      setError(null);
      try {
        const current = readOnboard() || {};
        writeKey(ONBOARD_KEY, JSON.stringify({ ...current, language: langId }));
        const chatId = session?.chatId || readKey(CHAT_KEY);
        await api.sendMessages(chatId, [languageMessage(langId), afterLanguageMessage()]);
        setStep('chat');
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    },
    [session],
  );

  /** "Start a new chat" — sab reset, nayi UID. */
  const restart = useCallback(() => {
    [UID_KEY, CHAT_KEY, ONBOARD_KEY, PROFILE_KEY].forEach(removeKey);
    setUid('');
    setSession(null);
    setStep('loading');
    setAttempt((n) => n + 1);
  }, []);

  const retry = useCallback(() => {
    setStep('loading');
    setAttempt((n) => n + 1);
  }, []);

  return { uid, session, step, error, busy, chooseProblem, chooseLanguage, restart, retry };
}

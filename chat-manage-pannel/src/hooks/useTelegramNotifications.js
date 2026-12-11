import { useEffect, useRef } from 'react';
import { api } from '../lib/api.js';
import {
  isConfigured,
  loadTelegramSettings,
  notifyMessage,
  notifyNewUser,
} from '../lib/telegram.js';

/**
 * TELEGRAM NOTIFICATIONS — admin app ka background watcher.
 *
 * Kya bhejta hai:
 *   1. 🆕 Naya user
 *   2. 📩 User ka har message (poora text + details) — "Message received"
 *   3. 🛠 Support ka har reply
 *   4. 🖼/📎 Image, PDF, file — seedha channel me
 *
 * Kaam kaise karta hai (seedha aur saaf):
 *   • Har 2 second me chat list dekhta hai.
 *   • Jis chat ka lastMessage time badla, uske saare messages fetch karke
 *     ek-ek karke bhejta hai — jo pehle nahi bheje gaye wahi.
 *   • Bheje gaye message ki id yaad rehti hai (localStorage), isliye duplicate
 *     nahi jaata aur page reload par purane messages dobara nahi aate.
 */

const SEEN_KEY = 'helpcenter.telegram.seen.v1';
const MAX_SEEN = 3000;
const POLL_MS = 2000;
const SEND_GAP = 120;
// onboarding ke technical messages — channel me nahi bhejte
const SKIP_RE = /^(Language: |User ID: |Problem: )/i;

const readSeen = () => {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
};

const writeSeen = (set) => {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...set].slice(-MAX_SEEN)));
  } catch {
    /* ignore */
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function useTelegramNotifications(enabled) {
  const enabledRef = useRef(false);
  enabledRef.current = enabled;
  const settingsRef = useRef(null);

  /* settings load + har 60s refresh */
  useEffect(() => {
    let alive = true;
    const pull = () => {
      loadTelegramSettings(api)
        .then((s) => {
          if (alive) settingsRef.current = s;
        })
        .catch(() => {});
    };
    pull();
    const timer = setInterval(() => {
      if (enabledRef.current) pull();
    }, 60 * 1000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const seen = readSeen(); // bhej diya
    const handled = new Map(); // chatId → jis lastMessage.at tak kaam ho gaya
    let seenLoaded = false; // pehli baar poori history mark karne ke baad
    let busy = false;
    let stopped = false;

    const waitSettings = async (tries = 30) => {
      for (let i = 0; i < tries; i += 1) {
        if (isConfigured(settingsRef.current)) return settingsRef.current;
        // eslint-disable-next-line no-await-in-loop
        await sleep(500);
        if (stopped) return null;
      }
      return null;
    };

    /** ek message bhejo (3 try). Kabhi throw nahi karta. */
    const sendOne = async (settings, chat, msg) => {
      const key = `msg:${chat.id}:${msg.id}`;
      if (seen.has(key) || !msg?.id) return;
      if (SKIP_RE.test(String(msg.text || '').trim())) {
        seen.add(key);
        return;
      }

      let attachments = Array.isArray(msg.attachments) ? msg.attachments : [];
      if (attachments.some((a) => a.chunked || !a.dataUrl)) {
        const full = [];
        for (const att of attachments) {
          try {
            // eslint-disable-next-line no-await-in-loop
            const dataUrl = await api.loadAttachment?.(chat.id, msg.id, att);
            full.push(dataUrl ? { ...att, dataUrl } : att);
          } catch {
            full.push(att);
          }
        }
        attachments = full;
      }

      for (let i = 1; i <= 3; i += 1) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await notifyMessage(settings, chat, {
            from: msg.from === 'support' ? 'support' : 'user',
            text: String(msg.text || ''),
            attachments,
            at: msg.createdAt || Date.now(),
          });
          seen.add(key);
          writeSeen(seen);
          return;
        } catch (e) {
          console.warn(`[telegram] send failed (${i}/3):`, e?.message || e);
          // eslint-disable-next-line no-await-in-loop
          await sleep(500 * i);
        }
      }
      // fail — `seen` me nahi daala, agli baar dobara try hoga
    };

    /** ek chat ke bache hue messages bhejo */
    const flushChat = async (settings, chat) => {
      let list = [];
      try {
        list = (await api.getMessages?.(chat.id)) || [];
      } catch {
        return;
      }
      for (const msg of list) {
        if (stopped) return;
        if (seen.has(`msg:${chat.id}:${msg.id}`)) continue;
        // eslint-disable-next-line no-await-in-loop
        await sendOne(settings, chat, msg);
        // eslint-disable-next-line no-await-in-loop
        await sleep(SEND_GAP);
      }
    };

    /** ek tick — list dekho, naya ho to bhejo */
    const tick = async () => {
      if (stopped || busy || !enabledRef.current) return;
      const settings = settingsRef.current;
      if (!isConfigured(settings)) return;

      busy = true;
      try {
        const chats = (await api.getChats?.()) || [];

        // pehli baar: purani history ko sirf "dekh liya" mark karo (spam nahi)
        if (!seenLoaded) {
          for (const chat of chats) {
            handled.set(chat.id, chat.lastMessage?.at || 0);
            try {
              // eslint-disable-next-line no-await-in-loop
              const list = (await api.getMessages?.(chat.id)) || [];
              list.forEach((m) => seen.add(`msg:${chat.id}:${m.id}`));
            } catch {
              /* ignore */
            }
          }
          writeSeen(seen);
          seenLoaded = true;
          return;
        }

        for (const chat of chats) {
          const at = chat.lastMessage?.at || 0;
          const isNewChat = !handled.has(chat.id);

          if (isNewChat) {
            handled.set(chat.id, at);
            try {
              // eslint-disable-next-line no-await-in-loop
              await notifyNewUser(settings, chat);
            } catch (e) {
              console.warn('[telegram] new user failed:', e?.message);
            }
            // eslint-disable-next-line no-await-in-loop
            await flushChat(settings, chat);
            continue;
          }

          if (at && at !== handled.get(chat.id)) {
            handled.set(chat.id, at);
            // eslint-disable-next-line no-await-in-loop
            await flushChat(settings, chat);
          }
        }
      } catch (e) {
        console.warn('[telegram] tick error:', e?.message);
      } finally {
        busy = false;
      }
    };

    const start = async () => {
      const settings = await waitSettings();
      if (!settings || stopped) return;
      const loop = () => {
        tick().finally(() => {
          if (!stopped) setTimeout(loop, POLL_MS);
        });
      };
      loop();
    };
    start();

    return () => {
      stopped = true;
    };
  }, []);
}

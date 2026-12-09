import { useEffect, useRef } from 'react';
import { api } from '../lib/api.js';
import {
  isConfigured,
  loadTelegramSettings,
  notifyMessage,
  notifyNewUser,
} from '../lib/telegram.js';

/**
 * TELEGRAM NOTIFICATIONS — background watcher (admin app me ek hi baar).
 *
 *  1. **Naya user** — chat list me jo chat naya aaya
 *  2. **Har message** — chat ke `lastMessage` ka time badla to us chat ke
 *     messages ek baar fetch karke, jo naye hain wahi bheje jaate hain
 *     (poora text + details)
 *  3. **Attachments** — image / PDF / file seedha channel me
 *
 * Halka design: har chat ki alag subscription nahi, sirf ek chat-list
 * subscription + zaroorat par ek message fetch. Isse requests kam rehti hain
 * aur notifications chhooti nahi.
 *
 * Dedupe: har bheji hui cheez ki id localStorage me yaad rehti hai, isliye
 * reload / re-render par purani notifications dobara nahi jaati.
 */

const SEEN_KEY = 'helpcenter.telegram.seen.v1';
const MAX_SEEN = 2000;
const SEND_GAP = 350; // Telegram rate-limit se bachne ke liye gap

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

export function useTelegramNotifications(enabled) {
  const enabledRef = useRef(false);
  const settingsRef = useRef(null);
  const seenRef = useRef(null); // bhej diya
  const claimedRef = useRef(new Set()); // bheja ja raha hai
  const chainRef = useRef(Promise.resolve());
  const lastAtRef = useRef(new Map()); // chatId → lastMessage.at jo dekh liya
  const bootedRef = useRef(false);

  enabledRef.current = enabled;

  /* ---------- settings load + har 60s refresh ---------- */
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
    seenRef.current = readSeen();

    const waitForSettings = async (tries = 40) => {
      for (let i = 0; i < tries; i += 1) {
        if (isConfigured(settingsRef.current)) return settingsRef.current;
        // eslint-disable-next-line no-await-in-loop
        await new Promise((r) => setTimeout(r, 500));
      }
      return null;
    };

    /* ek-ek karke bhejo — success par hi "bhej diya" mark hota hai */
    const runJob = (key, job) => {
      if (seenRef.current.has(key) || claimedRef.current.has(key)) return;
      claimedRef.current.add(key);

      chainRef.current = chainRef.current
        .then(async () => {
          const settings = await waitForSettings();
          if (!settings) {
            claimedRef.current.delete(key);
            return;
          }
          await job(settings);
          seenRef.current.add(key);
          writeSeen(seenRef.current);
          claimedRef.current.delete(key);
          await new Promise((r) => setTimeout(r, SEND_GAP));
        })
        .catch((e) => {
          claimedRef.current.delete(key);
          console.warn('[telegram] send failed:', e?.message);
        });
    };

    /* ek chat ke naye messages bhejo */

    const pushChatMessages = (chat) => {
      runJob(`fetch:${chat.id}`, async (settings) => {
        let list = [];
        try {
          list = (await api.getMessages?.(chat.id)) || [];
        } catch {
          return;
        }
        for (const msg of list) {
          const key = `msg:${chat.id}:${msg.id}`;
          if (seenRef.current.has(key)) continue;
          seenRef.current.add(key);
          writeSeen(seenRef.current);
          try {
            // eslint-disable-next-line no-await-in-loop
            await notifyMessage(settings, chat, {
              from: msg.from,
              text: msg.text,
              attachments: msg.attachments || [],
              at: msg.createdAt,
            });
          } catch (e) {
            console.warn('[telegram] message failed:', e?.message);
          }
          // eslint-disable-next-line no-await-in-loop
          await new Promise((r) => setTimeout(r, SEND_GAP));
        }
      });
    };

    /* ---------- ek hi subscription: chat list ---------- */
    const onChats = (list) => {
      if (!enabledRef.current) return;

      const chats = list || [];
      const booting = !bootedRef.current;

      for (const chat of chats) {
        const at = chat.lastMessage?.at || 0;
        const known = lastAtRef.current.get(chat.id);

        if (booting) {
          // app khulte waqt jo pehle se hai — bas yaad rakho, bhejo mat
          lastAtRef.current.set(chat.id, at);
          continue;
        }

        if (!lastAtRef.current.has(chat.id)) {
          // naya chat = naya user
          lastAtRef.current.set(chat.id, at);
          runJob(`chat:${chat.id}`, (s) => notifyNewUser(s, chat));
          if (at) pushChatMessages(chat);
          continue;
        }

        if (at && at !== known) {
          lastAtRef.current.set(chat.id, at);
          pushChatMessages(chat);
        }
      }

      bootedRef.current = true;
    };

    const unsub = api.subscribeChats(onChats, (e) =>
      console.warn('[telegram] subscribe error:', e?.message),
    );
    return () => unsub?.();
  }, []);
}

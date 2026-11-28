import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Ek chat ka live data (Firestore snapshot ya local polling) + actions.
 *
 * Messages OPTIMISTIC hain: send karte hi bubble turant (0ms) dikhta hai aur
 * uske saath entry animation chalti hai. Server se asli message aane par
 * wahi bubble replace ho jata hai (naya bubble dobara animate nahi hota).
 */
export function useChatSession(chatId) {
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(chatId ? 'loading' : 'idle');
  const [error, setError] = useState(null);
  const chatIdRef = useRef(chatId);
  const pendingRef = useRef([]); // optimistic (abhi save ho rahe) messages

  // ref ko render ke andar nahi likhte — effect me sync karte hain
  useEffect(() => {
    chatIdRef.current = chatId;
  }, [chatId]);

  useEffect(() => {
    if (!chatId) {
      setStatus('idle');
      return undefined;
    }
    setStatus('loading');
    setError(null);
    pendingRef.current = [];

    const unsubChat = api.subscribeChat(
      chatId,
      (data) => {
        setChat(data);
        setStatus('ready');
      },
      (err) => {
        setError(err);
        setStatus('error');
      },
    );

    // server list + abhi pending wale (jo server par nahi pahunche) jodo
    const unsubMessages = api.subscribeMessages(
      chatId,
      (list) => {
        const saved = new Set((list || []).map((m) => m.id));
        const stillPending = pendingRef.current.filter((m) => !saved.has(m.id));
        // jo server par pahunch gaye unhe pending se hata do
        if (stillPending.length !== pendingRef.current.length) {
          pendingRef.current = stillPending;
        }
        setMessages([...(list || []), ...stillPending]);
      },
      (err) => {
        setError(err);
        setStatus('error');
      },
    );

    return () => {
      unsubChat?.();
      unsubMessages?.();
    };
  }, [chatId]);

  const send = useCallback(async (payload) => {
    const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const optimistic = {
      id,
      from: payload.from === 'support' ? 'support' : 'user',
      text: String(payload.text || ''),
      attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
      replyTo: payload.replyTo || null,
      edited: false,
      status: payload.from === 'support' ? 'read' : 'sent',
      createdAt: Date.now(),
      pending: true,
    };

    // 1) turant dikha do (animation isi par chalegi)
    pendingRef.current = [...pendingRef.current, optimistic];
    setMessages((prev) => [...prev, optimistic]);

    // 2) server par bhejo
    try {
      const saved = await api.sendMessage(chatIdRef.current, payload);
      pendingRef.current = pendingRef.current.filter((m) => m.id !== id);
      setMessages((prev) => {
        const without = prev.filter((m) => m.id !== id);
        // server ne jo diya wo pehle se list me ho to duplicate na karo
        if (saved?.id && without.some((m) => m.id === saved.id)) return without;
        return saved ? [...without, saved] : without;
      });
      return saved;
    } catch (err) {
      // fail hua → bubble hata do aur error upar bhejo
      pendingRef.current = pendingRef.current.filter((m) => m.id !== id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      throw err;
    }
  }, []);

  const edit = useCallback(
    (messageId, text) => api.editMessage(chatIdRef.current, messageId, text),
    [],
  );
  const remove = useCallback(
    (messageId) => api.deleteMessage(chatIdRef.current, messageId),
    [],
  );
  const markRead = useCallback((who) => api.markRead(chatIdRef.current, who), []);

  return { chat, messages, status, error, send, edit, remove, markRead };
}

/**
 * TELEGRAM NOTIFICATIONS
 *
 * Admin Settings page me bot token + chat id set hote hain, aur wahan se:
 *   • har naye user ka notification
 *   • us user ke har message ka notification (poora text + details)
 *   • images / files / PDF — seedha channel me bhej diye jaate hain
 *
 * Settings Firestore me `settings/telegram` doc me rehti hain (taaki dusre device par
 * bhi wahi rahe). Firebase na chale to localStorage fallback.
 *
 * Telegram API browser se seedha call hoti hai (CORS allowed hai):
 *   https://api.telegram.org/bot<TOKEN>/sendMessage  (ya sendDocument / sendPhoto)
 */

const LS_KEY = 'helpcenter.telegram.v1';

export const EMPTY_SETTINGS = {
  botToken: '',
  chatId: '',
  notifyNewUser: true,
  notifyMessages: true,
  sendFiles: true,
};

/* ------------------------------ settings --------------------------------- */

const readLocal = () => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? { ...EMPTY_SETTINGS, ...JSON.parse(raw) } : { ...EMPTY_SETTINGS };
  } catch {
    return { ...EMPTY_SETTINGS };
  }
};

const writeLocal = (value) => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(value));
  } catch {
    /* ignore */
  }
};

/** Telegram settings load karo (Firestore se, warna localStorage se). */
export const loadTelegramSettings = async (api) => {
  const fallback = readLocal();
  try {
    const remote = await api.getSettings?.();
    const tg = remote?.telegram;
    if (tg && (tg.botToken || tg.chatId)) {
      const merged = { ...EMPTY_SETTINGS, ...tg };
      writeLocal(merged);
      return merged;
    }
  } catch {
    /* Firestore na chale to local */
  }
  return fallback;
};

/**
 * Settings save karo.
 *
 * Browser me hamesha save hoti hain (instant, offline bhi chalta hai).
 * Cloud copy (Firestore / dev-server) best-effort hai — agar backend na ho
 * (404/405) to save fail nahi hota, bas `synced: false` aa jata hai.
 */
export const saveTelegramSettings = async (api, value) => {
  const clean = {
    botToken: String(value.botToken || '').trim(),
    chatId: String(value.chatId || '').trim(),
    notifyNewUser: Boolean(value.notifyNewUser),
    notifyMessages: Boolean(value.notifyMessages),
    sendFiles: Boolean(value.sendFiles),
  };
  writeLocal(clean);

  let synced = false;
  let syncError = '';
  try {
    if (api.saveSettings) {
      await api.saveSettings({ telegram: clean });
      synced = true;
    }
  } catch (err) {
    // 404/405 = backend nahi hai (purana dev-server ya static hosting).
    // Save phir bhi ho gaya hai — browser me.
    syncError = err?.message || 'Cloud save failed';
  }

  return { ...clean, synced, syncError };
};

export const isConfigured = (s) => Boolean(s?.botToken && s?.chatId);

/* -------------------------------- helpers -------------------------------- */

const api2 = (token) => `https://api.telegram.org/bot${token}`;

/**
 * Telegram API call — 20s timeout ke saath.
 * Timeout zaroori hai: warna network atak jaye to sender hamesha ke liye
 * wahin ruk jata hai aur aage ki notifications band ho jaati hain.
 */
const call = async (token, method, body, isForm = false, timeoutMs = 20000) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(`${api2(token)}/${method}`, {
      method: 'POST',
      signal: ctrl.signal,
      ...(isForm ? { body } : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch (err) {
    clearTimeout(timer);
    throw new Error(err?.name === 'AbortError' ? 'Telegram timeout' : err?.message || 'network error');
  }
  clearTimeout(timer);
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok || data?.ok === false) {
    const why = data?.description || `HTTP ${res.status}`;
    throw new Error(why);
  }
  return data;
};

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const esc = escapeHtml;

const timeText = (ms) =>
  new Date(ms || Date.now()).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const bytes = (n) => {
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

/** Settings check — test message bhejkar. */
export const sendTestMessage = async (settings) => {
  if (!isConfigured(settings)) throw new Error('Bot token aur chat id dono chahiye');
  await call(
    settings.botToken,
    'sendMessage',
    {
      chat_id: settings.chatId,
      parse_mode: 'HTML',
      text: [
        '<b>✅ Help Center — test notification</b>',
        '',
        'Ye message aa gaya matlab token aur chat id sahi hain.',
        `Time: ${esc(timeText())}`,
      ].join('\n'),
    },
  );
};

/** Bot ka @username — UI me "connected as" dikhane ke liye. */
export const getBotInfo = async (token) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  let res;
  try {
    res = await fetch(`${api2(token)}/getMe`, { signal: ctrl.signal });
  } catch {
    clearTimeout(timer);
    throw new Error('Telegram se connect nahi ho paya (timeout)');
  }
  clearTimeout(timer);
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.ok === false) throw new Error(data?.description || 'Invalid bot token');
  return data.result;
};

/* ----------------------------- notifications ----------------------------- */

const userLine = (chat) => {
  const p = chat?.profile || {};
  return `👤 <b>${esc(p.name || 'Unknown user')}</b> <code>${esc(p.mobile || chat?.id || '')}</code>`;
};

const problemLine = (chat) => {
  const pr = chat?.profile?.problem;
  return pr ? `❓ Problem: ${esc(pr)}` : '';
};

/** Naya user aaya (onboarding shuru kiya). */
export const notifyNewUser = async (settings, chat) => {
  if (!isConfigured(settings) || !settings.notifyNewUser) return;
  const p = chat?.profile || {};
  const text = [
    '🆕 <b>New user</b>',
    '',
    userLine(chat),
    `🆔 User ID: <code>${esc(p.mobile || chat?.id || '—')}</code>`,
    p.email ? `✉️ ${esc(p.email)}` : '',
    `🕒 ${esc(timeText(chat?.createdAt))}`,
  ]
    .filter(Boolean)
    .join('\n');
  await call(settings.botToken, 'sendMessage', {
    chat_id: settings.chatId,
    parse_mode: 'HTML',
    text,
  });
};

/** User ka message (text + attachments). Attachments alag se bheje jaate hain. */
export const notifyMessage = async (settings, chat, message) => {
  if (!isConfigured(settings) || !settings.notifyMessages) return;

  const p = chat?.profile || {};
  const isSupport = message?.from === 'support';
  const text = message?.text ? esc(message.text) : '<i>(no text)</i>';

  const head = [
    isSupport ? '🛠 <b>Support reply</b>' : '📩 <b>Message received</b>',
    '',
    userLine(chat),
    `🆔 User ID: <code>${esc(p.mobile || chat?.id || '—')}</code>`,
    chat?.id && chat.id !== p.mobile ? `🔑 Chat: <code>${esc(chat.id)}</code>` : '',
    problemLine(chat),
    `🕒 ${esc(timeText(message?.at || message?.createdAt))}`,
    '',
    '———————————',
    text,
  ]
    .filter(Boolean)
    .join('\n');

  await call(settings.botToken, 'sendMessage', {
    chat_id: settings.chatId,
    parse_mode: 'HTML',
    text: head.slice(0, 4000),
  });

  if (!settings.sendFiles) return;

  for (const att of message?.attachments || []) {
    try {
      await sendAttachment(settings, chat, att, message);
    } catch {
      /* ek attachment fail ho to baaki chalti rahein */
    }
  }
};


/** Image → sendPhoto, baaki sab (PDF/file) → sendDocument. */
const sendAttachment = async (settings, chat, att, message) => {
  const p = chat?.profile || {};
  const caption = [
    `${att.kind === 'image' ? '🖼' : '📎'} <b>${esc(att.name || 'file')}</b>`,
    `${esc(bytes(att.size))}`,
    '',
    `${esc(p.name || 'Unknown user')} · <code>${esc(p.mobile || chat?.id || '')}</code>`,
    message?.from === 'support' ? '🛠 Support' : '💬 User',
  ].join('\n');

  const dataUrl = att.dataUrl || (await att.load?.());
  const [meta, b64] = String(dataUrl || '').split(',');
  if (!b64) return;

  const mime = /data:([^;]+)/.exec(meta)?.[1] || att.type || 'application/octet-stream';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);

  const isImage = (att.kind === 'image' || mime.startsWith('image/')) && !/gif/i.test(mime);
  const field = isImage ? 'photo' : 'document';

  const form = new FormData();
  form.append('chat_id', settings.chatId);
  form.append('caption', caption.slice(0, 1000));
  form.append('parse_mode', 'HTML');
  form.append(field, new Blob([arr], { type: mime }), att.name || 'file');

  await call(settings.botToken, isImage ? 'sendPhoto' : 'sendDocument', form, true);
};

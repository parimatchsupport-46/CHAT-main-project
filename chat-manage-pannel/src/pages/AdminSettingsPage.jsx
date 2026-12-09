import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  Copy,
  Send,
  WarningTriangle,
} from 'iconoir-react';
import { useToast } from '../components/Toast.jsx';
import { api, DATA_MODE } from '../lib/api.js';
import { navigate } from '../hooks/useHashRoute.js';
import {
  EMPTY_SETTINGS,
  getBotInfo,
  isConfigured,
  loadTelegramSettings,
  saveTelegramSettings,
  sendTestMessage,
} from '../lib/telegram.js';

/** ADMIN SETTINGS — Telegram notifications ka setup. */
export default function AdminSettingsPage({ admin, onLogout }) {
  const notify = useToast();
  const [form, setForm] = useState(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [bot, setBot] = useState(null);
  const [error, setError] = useState('');
  const [sync, setSync] = useState('');
  const [botError, setBotError] = useState('');

  useEffect(() => {
    let alive = true;
    loadTelegramSettings(api)
      .then((s) => {
        if (alive) setForm(s);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const checkBot = async (quiet = true) => {
    if (!form.botToken.trim()) return setBot(null);
    try {
      const info = await getBotInfo(form.botToken.trim());
      setBot(info);
      setBotError('');
      return info;
    } catch (err) {
      setBot(null);
      const why = /unauthorized/i.test(err?.message || '')
        ? 'Token Telegram ne accept nahi kiya'
        : err?.message || 'Bot check failed';
      setBotError(why);
      if (!quiet) setError(why);
      return null;
    }
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const clean = await saveTelegramSettings(api, form);
      setForm(clean);
      setSync(clean.synced ? 'cloud' : 'device');
      notify(clean.synced ? 'Settings saved' : 'Settings saved on this device');
      setError('');
      if (clean.botToken) checkBot(true);
    } catch (err) {
      setError(err?.message || 'Could not save settings');
      notify(err?.message || 'Could not save settings', 'warn');
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setError('');
    try {
      await saveTelegramSettings(api, form);
      await sendTestMessage(form);
      notify('Test message sent to Telegram ✅');
    } catch (err) {
      setError(err?.message || 'Test failed');
      notify(err?.message || 'Test failed', 'warn');
    } finally {
      setTesting(false);
    }
  };

  const copyChatId = async () => {
    try {
      await navigator.clipboard.writeText(form.chatId);
      notify('Chat id copied');
    } catch {
      notify('Copy failed', 'warn');
    }
  };

  return (
    <div className="app-shell">
      <div className="chat-card">
        <header className="chat-header admin-top">
          <button
            type="button"
            className="header-back"
            onClick={() => navigate('/')}
            aria-label="Back to inbox"
          >
            <ArrowLeft width={22} height={22} strokeWidth={2} color="#007AFF" />
          </button>
          <span className="header-text">
            <span className="header-name">Settings</span>
            <span className="header-status">Telegram notifications</span>
          </span>
        </header>

        <div className="settings-scroll">
          {loading ? (
            <p className="list-foot">Loading settings…</p>
          ) : (
            <>
              {/* ------------------------- Telegram ------------------------- */}
              <section className="set-card">
                <div className="set-head">
                  <span className="set-icon">✈️</span>
                  <div>
                    <h2 className="set-title">Telegram notifications</h2>
                    <p className="set-sub">
                      Har naya user aur har message aapke Telegram channel me aayega.
                    </p>
                  </div>
                </div>

                <label className="set-field">
                  <span className="set-label">Bot token</span>
                  <input
                    type="text"
                    className="set-input"
                    placeholder="123456789:AAH...xyz"
                    value={form.botToken}
                    onChange={(e) => set('botToken', e.target.value)}
                    onBlur={checkBot}
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                </label>

                {bot ? (
                  <p className="set-ok">
                    <CheckCircle width={15} height={15} strokeWidth={2} />
                    <span>
                      Connected as <b>@{bot.username}</b>
                    </span>
                  </p>
                ) : botError ? (
                  <p className="set-hint">
                    ⚠️ {botError} — token dobara check karo. Save phir bhi ho gaya hai.
                  </p>
                ) : (
                  <p className="set-hint">
                    @BotFather → <code>/newbot</code> → token yahan paste karo.
                  </p>
                )}

                <label className="set-field">
                  <span className="set-label">Channel / chat ID</span>
                  <span className="set-row">
                    <input
                      type="text"
                      className="set-input"
                      placeholder="-1001234567890  ya  @mychannel"
                      value={form.chatId}
                      onChange={(e) => set('chatId', e.target.value)}
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                    {form.chatId && (
                      <button
                        type="button"
                        className="set-icon-btn"
                        onClick={copyChatId}
                        aria-label="Copy chat id"
                      >
                        <Copy width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                      </button>
                    )}
                  </span>
                </label>

                <p className="set-hint">
                  Public channel ke liye <code>@channelname</code>. Private ke liye numeric id.
                  <br />
                  Bot ko channel ka <b>admin</b> banana zaroori hai — warna notification fail hoga.
                </p>

                <div className="set-toggles">
                  <Toggle
                    label="New user notification"
                    hint="Jab bhi koi naya user chat shuru kare"
                    checked={form.notifyNewUser}
                    onChange={(v) => set('notifyNewUser', v)}
                  />
                  <Toggle
                    label="Message notification"
                    hint="Har message ka poora text + details"
                    checked={form.notifyMessages}
                    onChange={(v) => set('notifyMessages', v)}
                  />
                  <Toggle
                    label="Send photos & files"
                    hint="Images, PDF aur baaki files seedha channel me"
                    checked={form.sendFiles}
                    onChange={(v) => set('sendFiles', v)}
                  />
                </div>

                {error && (
                  <p className="set-err">
                    <WarningTriangle width={15} height={15} strokeWidth={2} />
                    <span>{error}</span>
                  </p>
                )}

                <div className="set-actions">
                  <button type="button" className="set-btn" onClick={save} disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    className="set-btn is-ghost"
                    onClick={test}
                    disabled={testing || !isConfigured(form)}
                  >
                    <Send width={16} height={16} strokeWidth={2} color="#007AFF" />
                    {testing ? 'Sending…' : 'Send test'}
                  </button>
                </div>

                <p className="set-state">
                  Status:{' '}
                  {isConfigured(form) ? (
                    <b className="is-on">Active — notifications ja rahe hain</b>
                  ) : (
                    <b className="is-off">Off — token aur chat id bharo</b>
                  )}
                </p>

                {sync === 'device' && (
                  <p className="set-hint">
                    Saved on this browser. Cloud copy nahi bani (backend ne 404 diya) —
                    notifications phir bhi chalengi, bas dusre device par dobara daalni hongi.
                  </p>
                )}
              </section>

              {/* ------------------------- account ------------------------- */}
              <section className="set-card">
                <h2 className="set-title">Account</h2>
                <p className="set-sub">{admin?.email || '—'}</p>
                <p className="set-hint">
                  Data: {DATA_MODE === 'firebase' ? 'Firestore (cloud)' : 'Local dev server'}
                </p>
                <button type="button" className="set-btn is-danger" onClick={onLogout}>
                  Log out
                </button>
              </section>

              <p className="set-foot">
                Settings sabse pehle browser me save hoti hain, phir cloud
                (<code>settings/app</code>) me copy hoti hain — cloud na chale to bhi
                notifications kaam karti hain.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <button
      type="button"
      className={`set-toggle${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
    >
      <span className="set-toggle-text">
        <span className="set-toggle-label">{label}</span>
        <span className="set-toggle-hint">{hint}</span>
      </span>
      <span className="set-switch" aria-hidden="true">
        <span className="set-knob" />
      </span>
    </button>
  );
}

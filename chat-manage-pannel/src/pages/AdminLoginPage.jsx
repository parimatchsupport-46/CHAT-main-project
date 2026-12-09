import { useState } from 'react';
import { Eye, EyeClosed, Lock, Mail, WarningTriangle } from 'iconoir-react';
import { DATA_MODE, MODE_REASON } from '../lib/api.js';
import { DEMO_LOGIN } from '../lib/auth.js';

/** Demo login sirf developer ki machine par — public site par kabhi nahi. */
const isLocalHost = () => {
  try {
    const h = window.location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h.endsWith('.local');
  } catch {
    return false;
  }
};

/**
 * ADMIN LOGIN — ek baar login, session yaad rehta hai.
 * Firebase mode me aapka asli Firebase user (email + password) chalta hai.
 */
export default function AdminLoginPage({ onLogin, notice }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // demo login = local mode + developer ki machine
  const isDemo = DATA_MODE !== 'firebase' && isLocalHost();
  // production par Firebase na juda ho to saaf warning
  const modeWarning =
    DATA_MODE !== 'firebase' && !isLocalHost()
      ? `Firebase connect nahi hua${MODE_REASON ? ` — ${MODE_REASON}` : ''}. Firestore rules check karo.`
      : '';

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!email.trim()) return setError('Email daalo');
    if (!password) return setError('Password daalo');
    setBusy(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err?.message || 'Login nahi ho paya');
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="chat-card login-card">
        <div className="login-scroll">
          <div className="login-brand">
            <span className="login-avatar">
              <img src="/support-agent.png" alt="Help Center" />
              <span className="avatar-dot" />
            </span>
            <h1 className="login-title">Help Center</h1>
            <p className="login-sub">Admin panel · sign in to continue</p>
          </div>

          <form className="login-form" onSubmit={submit} noValidate>
            <label className="login-field">
              <span className="login-label">Email</span>
              <span className="login-input">
                <Mail width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={busy}
                />
              </span>
            </label>

            <label className="login-field">
              <span className="login-label">Password</span>
              <span className="login-input">
                <Lock width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={busy}
                />
                <button
                  type="button"
                  className="login-eye"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPass((v) => !v)}
                  tabIndex={-1}
                >
                  {showPass ? (
                    <EyeClosed width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                  ) : (
                    <Eye width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                  )}
                </button>
              </span>
            </label>

            {modeWarning && !error && (
              <p className="login-msg is-warn">
                <WarningTriangle width={15} height={15} strokeWidth={2} />
                <span>{modeWarning}</span>
              </p>
            )}

            {(error || notice) && (
              <p className={`login-msg${error ? ' is-error' : ' is-warn'}`}>
                <WarningTriangle width={15} height={15} strokeWidth={2} />
                <span>{error || notice}</span>
              </p>
            )}

            <button type="submit" className="login-cta" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>

            <p className="login-hint">
              Login ek baar karna hai — session is browser me yaad rehta hai.
            </p>

            {isDemo && (
              <div className="login-demo">
                <p className="login-demo-title">Local mode (Firebase off)</p>
                <p className="login-demo-text">
                  {DEMO_LOGIN.email} · {DEMO_LOGIN.password}
                </p>
                <button
                  type="button"
                  className="login-demo-fill"
                  onClick={() => {
                    setEmail(DEMO_LOGIN.email);
                    setPassword(DEMO_LOGIN.password);
                    setError('');
                  }}
                >
                  Use demo login
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

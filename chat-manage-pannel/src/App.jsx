import { useCallback, useEffect, useState } from 'react';
import { ToastProvider } from './components/Toast.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import AdminInboxPage from './pages/AdminInboxPage.jsx';
import AdminChatPage from './pages/AdminChatPage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminSettingsPage from './pages/AdminSettingsPage.jsx';
import { checkSession, signIn, signOutAdmin } from './lib/auth.js';
import { useTelegramNotifications } from './hooks/useTelegramNotifications.js';
import { DATA_MODE } from './lib/api.js';

/** Boot screen — session check ke dauraan chhota sa splash. */
function Splash() {
  return (
    <div className="app-shell">
      <div className="chat-card login-card">
        <div className="login-splash">
          <span className="login-avatar">
            <img src="/support-agent.png" alt="Help Center" />
            <span className="avatar-dot" />
          </span>
          <p className="login-splash-text">Help Center Admin</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const route = useHashRoute();
  const parts = route.split('/').filter(Boolean);

  // checking → in | out | blocked
  const [authState, setAuthState] = useState({ status: 'checking' });
  const [notice, setNotice] = useState('');

  // login ke baad background me Telegram notifications bhejta rehta hai
  useTelegramNotifications(authState.status === 'in');

  useEffect(() => {
    let alive = true;
    checkSession(DATA_MODE)
      .then((next) => {
        if (!alive) return;
        if (next.status === 'blocked') {
          setNotice('Ye account admin panel ke liye allowed nahi hai.');
        }
        setAuthState(next);
      })
      .catch(() => {
        if (alive) setAuthState({ status: 'out' });
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleLogin = useCallback(async (email, password) => {
    const next = await signIn(DATA_MODE, email, password);
    if (next.status === 'blocked') {
      setNotice('Ye account admin panel ke liye allowed nahi hai.');
      setAuthState({ status: 'out' });
      throw new Error('Ye account admin panel ke liye allowed nahi hai');
    }
    setNotice('');
    setAuthState(next);
  }, []);

  const handleLogout = useCallback(async () => {
    await signOutAdmin(DATA_MODE);
    setNotice('');
    setAuthState({ status: 'out' });
    if (window.location.hash) window.location.hash = '/';
  }, []);

  let page;
  if (authState.status === 'checking') {
    page = <Splash />;
  } else if (authState.status !== 'in') {
    page = <AdminLoginPage onLogin={handleLogin} notice={notice} />;
  } else if (parts[0] === 'settings') {
    page = <AdminSettingsPage admin={authState.user} onLogout={handleLogout} />;
  } else if (parts[0] === 'chat' && parts[1]) {
    page = (
      <AdminChatPage
        chatId={decodeURIComponent(parts[1])}
        admin={authState.user}
        onLogout={handleLogout}
      />
    );
  } else {
    page = <AdminInboxPage admin={authState.user} onLogout={handleLogout} />;
  }

  return <ToastProvider>{page}</ToastProvider>;
}

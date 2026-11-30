import { useEffect } from 'react';
import { RefreshDouble, WarningTriangle } from 'iconoir-react';
import ChatScreen from './components/ChatScreen.jsx';
import ProblemGate from './components/ProblemGate.jsx';
import LanguageGate from './components/LanguageGate.jsx';
import { ToastProvider, useToast } from './components/Toast.jsx';
import { useGuestSession } from './hooks/useGuestSession.js';
import { useChatSession } from './hooks/useChatSession.js';
import { MAX_BYTES } from './lib/api.js';
import { SUPPORT } from './data/constants.js';

const PEER = {
  name: SUPPORT.name,
  shortName: SUPPORT.shortName,
  initials: SUPPORT.initials,
  tone: SUPPORT.tone,
  online: SUPPORT.online,
  subtitle: SUPPORT.role,
  avatar: SUPPORT.avatar,
};

/** header me ye chhota UID badge dikhta hai */
function uidPeer(base, uid) {
  return uid ? { ...base, badge: `ID ${uid}` } : base;
}

function ChatApp({ session, uid, onNewChat }) {
  const notify = useToast();
  const { chat, messages, status, send, edit, remove, markRead } = useChatSession(session.chatId);
  const blocked = Boolean(chat?.blocked);

  // support ke messages user ne padh liye → read receipts
  useEffect(() => {
    if (messages.some((m) => m.from === 'support' && m.status !== 'read')) {
      markRead('user');
    }
  }, [messages, markRead]);

  return (
    <>
      {status === 'error' && (
        <div className="conn-banner">
          <WarningTriangle width={15} height={15} strokeWidth={2} color="#FF9500" />
          <span>Connection issue — retry ho raha hai…</span>
        </div>
      )}

      <ChatScreen
        messages={messages}
        chatId={session.chatId}
        meRole="user"
        peer={uidPeer(PEER, uid)}
        closed={blocked}
        closedText="Your account has been blocked. Please contact support."
        maxBytes={MAX_BYTES}
        onSend={({ text, attachments, replyTo }) =>
          send({ from: 'user', text, attachments, replyTo })
        }
        onEdit={(messageId, text) => edit(messageId, text)}
        onDelete={(messageId) => remove(messageId)}
        onBack={() => notify('This is your only conversation')}
        infoSheet={{
          title: SUPPORT.name,
          subtitle: SUPPORT.role,
          actions: [
            {
              key: 'new-chat',
              label: 'Start a new chat',
              icon: <RefreshDouble width={20} height={20} strokeWidth={1.9} color="#007AFF" />,
              onClick: onNewChat,
            },
          ],
        }}
        footnote={
          <>
            <span>Your ID</span>
            <span>·</span>
            <span className="footnote-uid">{uid}</span>
          </>
        }
      />
    </>
  );
}

/** Chat khulne tak ka halka loading screen (koi form nahi). */
function LoadingScreen({ label = 'Connecting to Help Center…' }) {
  return (
    <div className="boot-screen">
      <span className="boot-spinner" />
      <span className="boot-text">{label}</span>
    </div>
  );
}

function AppInner() {
  const { uid, session, step, error, busy, chooseProblem, chooseLanguage, restart, retry } =
    useGuestSession();

  if (step === 'error') {
    return (
      <div className="boot-screen">
        <WarningTriangle width={26} height={26} strokeWidth={1.9} color="#FF9500" />
        <span className="boot-text">Chat connect nahi ho payi</span>
        <span className="boot-sub">{error?.message || 'Server se baat nahi ho rahi'}</span>
        <button type="button" className="boot-retry" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  // 1) sabse pehle: UID + problem popup
  if (step === 'problem') {
    return (
      <ProblemGate
        uid={uid}
        busy={busy}
        error={error ? error.message : ''}
        onPick={chooseProblem}
      />
    );
  }

  // 2) chat chal rahi hai, bas language baaki hai (popup chat ke upar)
  if (step === 'language' && session) {
    return (
      <>
        <ChatApp session={session} uid={uid} onNewChat={restart} />
        <LanguageGate
          busy={busy}
          error={error ? error.message : ''}
          onPick={chooseLanguage}
        />
      </>
    );
  }

  // 3) poora chat
  if (step === 'chat' && session) {
    return <ChatApp session={session} uid={uid} onNewChat={restart} />;
  }

  return <LoadingScreen />;
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}

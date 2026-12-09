import { useEffect, useState } from 'react';
import { Copy, LogOut, Mail, Page, Prohibition, Trash, User } from 'iconoir-react';
import ChatScreen from '../components/ChatScreen.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/Toast.jsx';
import { useChatSession } from '../hooks/useChatSession.js';
import { api, DATA_MODE, MAX_BYTES } from '../lib/api.js';
import { contactLine, firstNameOf, formatIndianMobile, initialsOf, isRealMobile, toneOf } from '../lib/people.js';
import { navigate } from '../hooks/useHashRoute.js';

/** ADMIN — ek user ke saath chat. User ki messages par sirf copy/reply. */
export default function AdminChatPage({ chatId, admin, onLogout }) {
  const notify = useToast();
  const { chat, messages, send, edit, remove, markRead } = useChatSession(chatId);

  // admin ne chat kholi → user ke messages read
  useEffect(() => {
    if (messages.some((m) => m.from === 'user' && m.status !== 'read')) {
      markRead('support');
    }
  }, [messages, markRead]);

  const [confirm, setConfirm] = useState(null); // 'delete' | 'block' | 'unblock'
  const [working, setWorking] = useState(false);
  const blocked = Boolean(chat?.blocked);

  const doDelete = async () => {
    setWorking(true);
    try {
      await api.deleteChat(chatId);
      notify('User deleted');
      navigate('/');
    } catch (err) {
      notify(err?.message || 'Delete nahi hua', 'warn');
    } finally {
      setWorking(false);
      setConfirm(null);
    }
  };

  const doBlock = async () => {
    const next = !blocked;
    setWorking(true);
    try {
      await api.blockChat(chatId, next);
      notify(next ? 'User blocked' : 'User unblocked');
    } catch (err) {
      notify(err?.message || 'Block nahi hua', 'warn');
    } finally {
      setWorking(false);
      setConfirm(null);
    }
  };

  const profile = chat?.profile;
  const peer = {
    name: profile?.name || 'Loading…',
    shortName: profile ? firstNameOf(profile.name) : 'User',
    initials: initialsOf(profile?.name || ''),
    tone: toneOf(profile?.mobile),
    online: false,
    subtitle: profile ? contactLine(profile) : 'Connecting…',
    highlightSubtitle: false,
  };

  const copy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied`);
    } catch {
      notify(value);
    }
  };

  return (
    <>
      <ChatScreen
      messages={messages}
      chatId={chatId}
      meRole="support"
      peer={peer}
      maxBytes={MAX_BYTES}
      onSend={({ text, attachments, replyTo }) =>
        send({ from: 'support', text, attachments, replyTo })
      }
      onEdit={(messageId, text) => edit(messageId, text)}
      onDelete={(messageId) => remove(messageId)}
      onBack={() => navigate('/')}
      closed={blocked}
      closedText="This user is blocked — unblock karke reply bhejo." 
      infoSheet={{
        title: profile?.name || 'User',
        subtitle: profile ? contactLine(profile) : 'Details load ho rahi hain…',
        actions: [
          ...(profile && isRealMobile(profile.mobile)
            ? [
                {
                  key: 'copy-mobile',
                  label: 'Copy mobile number',
                  icon: <Copy width={20} height={20} strokeWidth={1.9} color="#5AC8FA" />,
                  onClick: () => copy(formatIndianMobile(profile.mobile), 'Mobile number'),
                },
              ]
            : []),
          ...(profile?.email
            ? [
                {
                  key: 'copy-email',
                  label: 'Copy email id',
                  icon: <Mail width={20} height={20} strokeWidth={1.9} color="#007AFF" />,
                  onClick: () => copy(profile.email, 'Email id'),
                },
              ]
            : []),
          {
            key: 'profile',
            label: 'View user profile',
            icon: <User width={20} height={20} strokeWidth={1.9} color="#8E8E93" />,
            onClick: () =>
              notify(
                profile ? `${profile.name} · ${contactLine(profile)}` : 'Profile load ho rahi hai',
              ),
          },
          {
            key: 'block',
            label: blocked ? 'Unblock this user' : 'Block this user',
            tone: blocked ? undefined : 'danger',
            icon: (
              <Prohibition
                width={20}
                height={20}
                strokeWidth={1.9}
                color={blocked ? '#34C759' : '#FF9500'}
              />
            ),
            onClick: () => setConfirm(blocked ? 'unblock' : 'block'),
          },
          {
            key: 'delete',
            label: 'Delete user',
            tone: 'danger',
            icon: <Trash width={20} height={20} strokeWidth={1.9} color="#FF3B30" />,
            onClick: () => setConfirm('delete'),
          },
          {
            key: 'logout',
            label: `Log out${admin?.email ? ` (${admin.email})` : ''}`,
            tone: 'danger',
            icon: <LogOut width={20} height={20} strokeWidth={1.9} color="#FF3B30" />,
            onClick: () => onLogout?.(),
          },
          ...(DATA_MODE === 'local'
            ? [
                {
                  key: 'reset',
                  label: 'Restore demo data',
                  icon: <Page width={20} height={20} strokeWidth={1.9} color="#8E8E93" />,
                  onClick: async () => {
                    try {
                      await api.resetDemo();
                      notify('Demo data restored');
                      navigate('/');
                    } catch (err) {
                      notify(err?.message || 'Reset nahi hua', 'warn');
                    }
                  },
                },
              ]
            : []),
        ],
      }}
      footnote={
        <>
          <span>{DATA_MODE === 'firebase' ? 'Firebase' : 'Local dev'}</span>
          <span>·</span>
          <button type="button" className="footnote-link" onClick={() => navigate('/')}>
            Back to inbox →
          </button>
        </>
      }
      />

      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this user?"
        message={`${profile?.name || 'This user'} aur uski saari messages hamesha ke liye delete ho jayengi. Ye undo nahi hoga.`}
        confirmLabel={working ? 'Deleting…' : 'Delete'}
        onClose={() => setConfirm(null)}
        onConfirm={doDelete}
      />

      <ConfirmDialog
        open={confirm === 'block'}
        title="Block this user?"
        message="Blocked user na message bhej payega na naya chat khol payega. Aap baad me unblock kar sakte hain."
        confirmLabel={working ? 'Blocking…' : 'Block'}
        onClose={() => setConfirm(null)}
        onConfirm={doBlock}
      />

      <ConfirmDialog
        open={confirm === 'unblock'}
        title="Unblock this user?"
        message="Unblock karne ke baad user dobara message bhej payega."
        confirmLabel={working ? 'Unblocking…' : 'Unblock'}
        danger={false}
        onClose={() => setConfirm(null)}
        onConfirm={doBlock}
      />
    </>
  );
}

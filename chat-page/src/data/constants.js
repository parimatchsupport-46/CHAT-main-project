/** App / brand ka naam — dono apps me same. */
export const BRAND = {
  name: 'Help Center',
  fullName: 'Parimatch Help Center',
  agentTitle: 'Help Center Support',
};

/** Support agent (dusri taraf) — dono apps me same identity. */
export const SUPPORT = {
  name: 'Rahul Sharma',
  shortName: 'Rahul',
  initials: 'RS',
  role: 'Help Center · Support',
  tone: 1,
  online: true,
  /** Support agent ka avatar (public/support-agent.png). */
  avatar: '/support-agent.png',
};

/** Onboarding step 1 — user apni problem chunta hai (popup me). */
export const PROBLEMS = [
  { id: 'deposit', label: 'Deposit problem' },
  { id: 'withdrawal', label: 'Withdrawal problem' },
  { id: 'account', label: 'Account problem' },
  { id: 'bonus', label: 'Bonus problem' },
  { id: 'other', label: 'Other problem' },
];

/** Onboarding step 2 — language (flags inline SVG se aate hain). */
export const LANGUAGES = [
  { id: 'en', label: 'English', native: 'UK', flag: 'gb' },
  { id: 'hi', label: 'Hindi', native: 'हिन्दी', flag: 'in' },
];

export const labelOfProblem = (id) =>
  PROBLEMS.find((p) => p.id === id)?.label || 'Other problem';

export const labelOfLanguage = (id) =>
  LANGUAGES.find((l) => l.id === id)?.label || 'English';

export const QUICK_EMOJIS = [
  '😀','😂','🙂','😍','😊','😎','🤝','👍','🙏','👏','🔥','🎉',
  '❤️','💙','✨','✅','📦','🚚','⏰','📎','📷','💬','🌿','🙌',
];

/** localStorage keys — ek baar set, baar baar nahi. */
export const PROFILE_KEY = 'eden.chat.profile.v1';
export const UID_KEY = 'helpcenter.uid.v1';
export const ONBOARD_KEY = 'helpcenter.onboard.v1';

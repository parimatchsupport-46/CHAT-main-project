/** Profile se display-friendly values nikalne ke helpers. */

export const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';

/** Guest ids (jaise `guest_a1b2c3`) me digits nahi hote — unke liye hash use karte hain. */
const hashOf = (str = '') => {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) % 1000003;
  return h;
};

export const toneOf = (mobile = '') => {
  const digits = String(mobile).replace(/\D/g, '');
  if (!digits) return (hashOf(String(mobile)) % 6) + 1;
  const last = Number(digits.slice(-2)) || 0;
  return (last % 6) + 1;
};

export const formatIndianMobile = (mobile = '') => {
  const d = String(mobile).replace(/\D/g, '');
  if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  return mobile;
};

export const isRealMobile = (mobile = '') => /^\d{10}$/.test(String(mobile).replace(/\D/g, ''));

/** Chat header / info sheet ke liye ek line ka contact. */
export const contactLine = (profile) => {
  if (!profile) return 'Connecting…';
  if (isRealMobile(profile.mobile)) {
    const num = formatIndianMobile(profile.mobile);
    return profile.email ? `${num} · ${profile.email}` : num;
  }
  // guest user — koi contact detail nahi di gayi
  return profile.email || 'Guest user';
};

export const firstNameOf = (name = '') => name.trim().split(/\s+/)[0] || 'User';

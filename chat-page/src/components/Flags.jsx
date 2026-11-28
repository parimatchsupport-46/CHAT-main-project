/** Language ke liye chhote round flags — CSS se bane hue (koi external image nahi). */

export function FlagGB({ size = 28 }) {
  const id = `gb-clip-${size}`;
  return (
    <svg
      className="flag-ico"
      viewBox="0 0 60 60"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={id}>
          <circle cx="30" cy="30" r="30" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="60" height="60" fill="#012169" />
        {/* diagonal white + red crosses */}
        <path d="M0 0 L60 60 M60 0 L0 60" stroke="#ffffff" strokeWidth="13" />
        <path d="M0 0 L60 60 M60 0 L0 60" stroke="#C8102E" strokeWidth="6" />
        {/* straight white + red crosses */}
        <path d="M30 0 V60 M0 30 H60" stroke="#ffffff" strokeWidth="20" />
        <path d="M30 0 V60 M0 30 H60" stroke="#C8102E" strokeWidth="12" />
      </g>
    </svg>
  );
}

export function FlagIN({ size = 28 }) {
  const id = `in-clip-${size}`;
  const band = 60 / 3;
  return (
    <svg
      className="flag-ico"
      viewBox="0 0 60 60"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={id}>
          <circle cx="30" cy="30" r="30" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="60" height={band} fill="#FF9933" />
        <rect y={band} width="60" height={band} fill="#ffffff" />
        <rect y={band * 2} width="60" height={band} fill="#138808" />
        {/* Ashoka Chakra */}
        <circle cx="30" cy="30" r="7" fill="none" stroke="#000080" strokeWidth="1.7" />
        <circle cx="30" cy="30" r="2" fill="#000080" />
        <g stroke="#000080" strokeWidth="1.1">
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="30"
              y1="23"
              x2="30"
              y2="37"
              transform={`rotate(${deg} 30 30)`}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

const FLAGS = {
  gb: FlagGB,
  in: FlagIN,
};

/** flag id ('gb' | 'in') se icon. */
export default function Flag({ code = 'gb', size = 28 }) {
  const Cmp = FLAGS[code] || FlagGB;
  return <Cmp size={size} />;
}

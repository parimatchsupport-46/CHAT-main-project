/**
 * Help Center ka logo — support agent (headset) artwork.
 * Yahi artwork favicon me bhi hai (index.html), taaki tab icon aur app logo
 * bilkul same lage. Image: `public/support-agent.png`
 */
const IMAGE = '/support-agent.png';

export default function BrandLogo({ className = 'brand-mark', size = 66 }) {
  return (
    <span
      className={className}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Help Center"
    >
      <img
        src={IMAGE}
        alt="Help Center"
        width={size}
        height={size}
        style={{ width: size, height: size, objectFit: 'contain', display: 'block' }}
      />
    </span>
  );
}

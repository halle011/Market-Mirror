/** The M over its own reflection: chrome on top (the market), holo below (you). */
export function LogoMark({ className = 'mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="mm-logo-ch" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#9aa0a9" />
          <stop offset="1" stopColor="#eef0f3" />
        </linearGradient>
        <linearGradient id="mm-logo-hl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7cf3ff" />
          <stop offset=".5" stopColor="#9e8bff" />
          <stop offset="1" stopColor="#ff8ad6" />
        </linearGradient>
        <linearGradient id="mm-logo-fd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="mm-logo-fm">
          <rect x="0" y="20" width="40" height="20" fill="url(#mm-logo-fd)" />
        </mask>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="#0c0c11" stroke="rgba(255,255,255,.16)" />
      <path d="M9 20V7l11 9 11-9v13" fill="none" stroke="url(#mm-logo-ch)" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M9 20v13l11-9 11 9V20" fill="none" stroke="url(#mm-logo-hl)" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" mask="url(#mm-logo-fm)" />
      <line x1="5" y1="20" x2="35" y2="20" stroke="#fff" strokeOpacity=".5" strokeWidth=".8" />
    </svg>
  );
}

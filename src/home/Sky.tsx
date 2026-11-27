/** The decorative sky behind the greeting. hero.css decides what shows at each time of day. */
export function Sky() {
  return (
    <div className="hm-sky" aria-hidden="true">
      <i className="hm-orb" /><i className="hm-stars" /><i className="hm-rainbow" />
      <i className="hm-shoot s1" /><i className="hm-shoot s2" /><i className="hm-shoot s3" />
      {['c1', 'c2', 'c3', 'c4'].map((cloud) => (
        <svg key={cloud} className={`hm-cloud ${cloud}`} viewBox="0 0 220 96" focusable="false"><use href="#hm-cl" /></svg>
      ))}
      <svg width="0" height="0" className="absolute" focusable="false">
        <defs>
          <linearGradient id="hm-clg" x1="0" y1="0" x2="0" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0" style={{ stopColor: 'var(--cl-top)' }} />
            <stop offset="1" style={{ stopColor: 'var(--cl-bot)' }} />
          </linearGradient>
          <symbol id="hm-cl" viewBox="0 0 220 96">
            <g fill="url(#hm-clg)">
              <ellipse cx="110" cy="76" rx="100" ry="16" />
              <circle cx="52" cy="64" r="26" /><circle cx="88" cy="46" r="34" />
              <circle cx="132" cy="40" r="38" /><circle cx="172" cy="58" r="28" />
            </g>
            <g fill="#fff" opacity=".55"><ellipse cx="96" cy="30" rx="26" ry="9" /><ellipse cx="140" cy="22" rx="22" ry="7" /></g>
          </symbol>
        </defs>
      </svg>
    </div>
  )
}

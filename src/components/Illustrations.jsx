function Stroke({ children }) {
  return (
    <g fill="none" stroke="#3E3A39" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  );
}

function GlyphShape({ name }) {
  if (name === 'temple') {
    return (
      <Stroke>
        <path d="M20 4 L28 12 H12 Z" fill="#F6D27A" />
        <rect x="14" y="12" width="12" height="10" fill="#F2A497" />
        <path d="M8 22h24" />
      </Stroke>
    );
  }
  if (name === 'elephant') {
    return (
      <Stroke>
        <path d="M8 18c2-6 8-8 14-6 4 1 6 4 8 4 0 4-2 6-4 6-2 4-6 4-8 2-4 2-8 0-10-6z" fill="#B9DAA5" />
        <path d="M14 16c0 4 2 8 2 8" />
        <circle cx="22" cy="14" r="0.8" fill="#3E3A39" />
      </Stroke>
    );
  }
  if (name === 'market') {
    return (
      <Stroke>
        <path d="M6 16 L20 8 L34 16" fill="#F2A497" />
        <path d="M10 16v8h20v-8" />
        <path d="M16 24v-5h8v5" />
      </Stroke>
    );
  }
  if (name === 'work') {
    return (
      <Stroke>
        <rect x="8" y="10" width="24" height="14" rx="2" fill="#A8D3E6" />
        <path d="M14 24h12" />
        <path d="M16 14h8" />
      </Stroke>
    );
  }
  if (name === 'hobbit') {
    return (
      <Stroke>
        <path d="M4 24c4-8 8-14 16-14s12 6 16 14" fill="#B9DAA5" />
        <circle cx="20" cy="16" r="6" fill="#F6D27A" />
        <circle cx="20" cy="16" r="1.2" fill="#3E3A39" />
      </Stroke>
    );
  }
  if (name === 'volcano') {
    return (
      <Stroke>
        <path d="M4 25 L16 8 L22 16 L34 6 L38 25 Z" fill="#F2A497" />
        <path d="M30 10c2-3 4-3 5 0" />
        <path d="M6 25 H36" />
      </Stroke>
    );
  }
  if (name === 'film') {
    return (
      <Stroke>
        <rect x="6" y="8" width="18" height="14" rx="2" fill="#DED2ED" />
        <path d="M24 12h8l4 4v8H24z" fill="#F6D27A" />
        <circle cx="12" cy="15" r="2" />
      </Stroke>
    );
  }
  if (name === 'final') {
    return (
      <Stroke>
        <path d="M3 22c2 0 3-7 6-12 3 5 4 12 6 12" fill="#F6D27A" />
        <ellipse cx="27" cy="16" rx="8" ry="5" transform="rotate(-24 27 16)" fill="#F6D27A" />
        <path d="M24 16h6" />
      </Stroke>
    );
  }
  if (name === 'ferry') {
    return (
      <Stroke>
        <path d="M4 18h28l-4 6H8z" fill="#A8D3E6" />
        <rect x="14" y="10" width="12" height="8" rx="1.5" fill="#fff" />
        <circle cx="18" cy="14" r="1" fill="#3E3A39" />
        <circle cx="22" cy="14" r="1" fill="#3E3A39" />
      </Stroke>
    );
  }
  if (name === 'whale') {
    return (
      <Stroke>
        <path d="M6 18c6-8 16-8 22-2 2 4-2 6-6 5-6 4-12 2-16-3z" fill="#A8D3E6" />
        <path d="M28 12c4-4 8-2 8 2" />
        <circle cx="14" cy="16" r="0.8" fill="#3E3A39" />
      </Stroke>
    );
  }
  if (name === 'stars') {
    return (
      <Stroke>
        <path d="M14 24 V14 L22 8 L30 14 V24" fill="#fff" />
        <path d="M18 24v-5h4v5" />
        <circle cx="8" cy="8" r="1" fill="#F6D27A" />
        <circle cx="34" cy="6" r="1" fill="#F6D27A" />
      </Stroke>
    );
  }
  if (name === 'peak') {
    return (
      <Stroke>
        <path d="M4 24 L16 8 L22 16 L36 6 L40 24 Z" fill="#A8D3E6" />
        <path d="M30 12 L36 6 L38 14 Z" fill="#fff" />
      </Stroke>
    );
  }
  if (name === 'penguin') {
    return (
      <Stroke>
        <ellipse cx="20" cy="16" rx="7" ry="9" fill="#fff" />
        <ellipse cx="20" cy="18" rx="3.5" ry="5" fill="#F6D27A" />
        <circle cx="18" cy="13" r="0.8" fill="#3E3A39" />
        <circle cx="22" cy="13" r="0.8" fill="#3E3A39" />
        <path d="M16 24h8" />
      </Stroke>
    );
  }
  if (name === 'steam') {
    return (
      <Stroke>
        <path d="M6 24h28" />
        <path d="M12 24c0-6 4-6 4-10" />
        <path d="M22 24c0-5 5-6 4-12" />
        <circle cx="14" cy="10" r="1.4" fill="#F2A497" />
        <circle cx="26" cy="8" r="1.6" fill="#F2A497" />
      </Stroke>
    );
  }
  if (name === 'lake') {
    return (
      <Stroke>
        <path d="M8 10v8" />
        <path d="M5 18c3 2 6 2 8 0" fill="#A8D3E6" />
        <path d="M16 20c6-4 12-4 18 0v5H16z" fill="#A8D3E6" />
      </Stroke>
    );
  }
  if (name === 'drive' || name === 'return') {
    return (
      <Stroke>
        <path d="M6 18h22l-3-6h-8l-4 6z" fill="#B9DAA5" />
        <circle cx="12" cy="20" r="2.4" fill="#fff" />
        <circle cx="24" cy="20" r="2.4" fill="#fff" />
      </Stroke>
    );
  }
  if (name === 'capital') {
    return (
      <Stroke>
        <rect x="8" y="12" width="16" height="12" fill="#A8D3E6" />
        <path d="M8 12 L16 6 L24 12" fill="#F6D27A" />
      </Stroke>
    );
  }
  return (
    <Stroke>
      <path d="M2 16h16l6-5 2 2-6 4h6l3-2v4l-3-2H10L7 20H4z" fill="#A8D3E6" />
    </Stroke>
  );
}

export function DayGlyph({ name, label }) {
  return (
    <svg className="day-glyph" viewBox="0 0 40 30" width="40" height="30" role="img" aria-label={label}>
      <GlyphShape name={name} />
    </svg>
  );
}

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 168 66" width="168" height="66" role="img" aria-label="清邁佛塔、大象與山">
      <path d="M8 58h152" stroke="#3E3A39" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M28 54 L40 28 L52 54 Z" fill="#F6D27A" stroke="#3E3A39" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="34" y="42" width="12" height="12" fill="#F2A497" stroke="#3E3A39" strokeWidth="2" />
      <path d="M70 50c4-12 14-16 22-8 6 2 10 6 12 6 0 6-4 8-8 8-2 4-8 4-12 2-6 2-12-2-14-8z" fill="#B9DAA5" stroke="#3E3A39" strokeWidth="2" strokeLinejoin="round" />
      <path d="M118 54 L132 24 L142 36 L154 18 L164 54 Z" fill="#A8D3E6" stroke="#3E3A39" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

export function EyeIcon({ off = false }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" fill="#fff" stroke="#3E3A39" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.4" fill="#3E3A39" />
      {off ? <path d="M5 19L19 5" stroke="#3E3A39" strokeWidth="1.8" strokeLinecap="round" /> : null}
    </svg>
  );
}

/* Small decorative line-art used inside fact cards (ШАД-style, brand green). */

export function GraphArt() {
  return (
    <svg
      viewBox="0 0 300 92"
      fill="none"
      aria-hidden="true"
      style={{ width: '100%', maxWidth: 300 }}
    >
      <g stroke="#2F5A43" strokeWidth="1" opacity=".55">
        <line x1="30" y1="58" x2="82" y2="24" />
        <line x1="30" y1="58" x2="126" y2="62" />
        <line x1="82" y1="24" x2="126" y2="62" />
        <line x1="126" y1="62" x2="180" y2="32" />
        <line x1="126" y1="62" x2="150" y2="82" />
        <line x1="180" y1="32" x2="264" y2="40" />
        <line x1="180" y1="32" x2="222" y2="72" />
        <line x1="222" y1="72" x2="264" y2="40" />
      </g>
      <g fill="#FFFFFF" stroke="#2F5A43" strokeWidth="1">
        <circle cx="82" cy="24" r="4" />
        <circle cx="126" cy="62" r="4" />
        <circle cx="264" cy="40" r="4" />
        <circle cx="222" cy="72" r="4" />
        <circle cx="150" cy="82" r="4" />
      </g>
      <g fill="#2F5A43">
        <circle cx="30" cy="58" r="4.5" />
        <circle cx="180" cy="32" r="4.5" />
      </g>
    </svg>
  );
}

export function SignalArt() {
  return (
    <svg
      viewBox="0 0 300 40"
      fill="none"
      aria-hidden="true"
      style={{ width: '100%', maxWidth: 300 }}
    >
      <path
        d="M0 28 H36 V10 H72 V28 H104 V10 H168 V28 H208 V10 H244 V28 H300"
        stroke="#2F5A43"
        strokeWidth="1.5"
        strokeLinejoin="round"
        opacity=".8"
      />
      <g fill="#2F5A43">
        <circle cx="36" cy="10" r="2.5" />
        <circle cx="104" cy="10" r="2.5" />
        <circle cx="208" cy="10" r="2.5" />
      </g>
    </svg>
  );
}

export function PracticeArt() {
  // abstract geometric figures (circle / triangle / diamond), each with a green
  // core — a lineup of different task types, lots of geometry to practise on
  return (
    <svg
      viewBox="0 0 300 92"
      fill="none"
      aria-hidden="true"
      style={{ width: '100%', maxWidth: 300 }}
    >
      <g stroke="#2F5A43" strokeWidth="1.2" fill="none" strokeLinejoin="round">
        <circle cx="45" cy="50" r="21" opacity=".75" />
        <rect x="95" y="30" width="40" height="40" rx="3" opacity=".6" />
        <rect x="167" y="32" width="36" height="36" rx="3" opacity=".7" transform="rotate(45 185 50)" />
        <path d="M255 28 L274 39 L274 61 L255 72 L236 61 L236 39 Z" opacity=".65" />
      </g>
      <g fill="#2F5A43">
        <circle cx="45" cy="50" r="3.5" />
        <circle cx="115" cy="50" r="3.5" />
        <circle cx="185" cy="50" r="3.5" />
        <circle cx="255" cy="50" r="3.5" />
      </g>
    </svg>
  );
}

export function ReachArt() {
  // a path through a milestone node that keeps going beyond it (works further)
  return (
    <svg
      viewBox="0 0 252 54"
      fill="none"
      aria-hidden="true"
      style={{ width: '100%', maxWidth: 252 }}
    >
      <path d="M8 42 L116 28" stroke="#2F5A43" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
      <path
        d="M116 28 L232 13"
        stroke="#2F5A43"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="4 6"
        opacity=".5"
      />
      <g stroke="#2F5A43" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M232 13 L221 9 M232 13 L226 21" />
      </g>
      <circle cx="116" cy="28" r="4.5" fill="#2F5A43" />
    </svg>
  );
}

export function BitsArt() {
  return (
    <svg
      viewBox="0 0 240 43"
      fill="none"
      aria-hidden="true"
      style={{ width: '100%', maxWidth: 248 }}
    >
      <g stroke="#2F5A43" strokeWidth="1" opacity=".35">
        <rect x="60" y="0" width="11" height="11" rx="1.5" />
        <rect x="160" y="0" width="11" height="11" rx="1.5" />
        <rect x="200" y="0" width="11" height="11" rx="1.5" />
        <rect x="0" y="16" width="11" height="11" rx="1.5" />
        <rect x="40" y="16" width="11" height="11" rx="1.5" />
        <rect x="180" y="16" width="11" height="11" rx="1.5" />
        <rect x="220" y="16" width="11" height="11" rx="1.5" />
        <rect x="100" y="32" width="11" height="11" rx="1.5" />
        <rect x="160" y="32" width="11" height="11" rx="1.5" />
      </g>
      <g fill="#2F5A43">
        <rect x="20" y="0" width="11" height="11" rx="1.5" />
        <rect x="80" y="0" width="11" height="11" rx="1.5" opacity=".7" />
        <rect x="60" y="16" width="11" height="11" rx="1.5" />
        <rect x="120" y="16" width="11" height="11" rx="1.5" opacity=".8" />
        <rect x="20" y="32" width="11" height="11" rx="1.5" opacity=".7" />
        <rect x="140" y="32" width="11" height="11" rx="1.5" />
      </g>
    </svg>
  );
}

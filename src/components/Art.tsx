/** Lembar jawaban dengan pensil. */
export function SheetArt() {
  return (
    <svg className="art" viewBox="0 0 160 160" aria-hidden>
      <g transform="rotate(-9 80 80)">
        <rect x="26" y="18" width="92" height="136" rx="10" fill="#fff" />
        <rect x="38" y="32" width="44" height="7" rx="3.5" fill="#121c3a" />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <circle key={`${row}${col}`} cx={45 + col * 18} cy={60 + row * 21} r="6.2" strokeWidth="2.2" stroke="#1b3a9c" fill={[1, 3, 0, 2][row] === col ? "#1b3a9c" : "none"} />
          )),
        )}
      </g>
      <g transform="translate(104 34) rotate(24)">
        <path d="M0 0h20v78l-10 18L0 78z" fill="#bf1526" />
        <path d="M0 78h20l-10 18z" fill="#ffe2d2" />
        <path d="M6.5 89.5h7L10 96z" fill="#121c3a" />
        <rect y="-12" width="20" height="13" rx="3" fill="#121c3a" />
      </g>
    </svg>
  );
}

/** Pertanyaan dan jawaban bersumber. */
export function TalkArt() {
  return (
    <svg className="art" viewBox="0 0 160 160" aria-hidden>
      <path d="M58 14h78a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14h-6v16l-18-16H58a14 14 0 0 1-14-14V28a14 14 0 0 1 14-14z" fill="#121c3a" />
      <text x="97" y="60" fontSize="42" fontWeight="800" textAnchor="middle" fill="#ffd23c">?</text>
      <path d="M26 88h72a12 12 0 0 1 12 12v36a12 12 0 0 1-12 12H44l-16 12v-12h-2a12 12 0 0 1-12-12v-36a12 12 0 0 1 12-12z" fill="#fff" />
      <path d="M30 106h62M30 119h62M30 132h34" stroke="#1b3a9c" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/** Dua pesan grup: satu ditandai palsu, satu benar. */
export function WarnArt() {
  return (
    <svg className="art" viewBox="0 0 160 160" aria-hidden>
      <path d="M14 8h92a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H26L12 64V20A12 12 0 0 1 14 8z" fill="#fff" />
      <path d="M28 24h66M28 37h40" stroke="#121c3a" strokeWidth="6" strokeLinecap="round" />
      <circle cx="120" cy="50" r="16" fill="#bf1526" />
      <path d="M114 44l12 12M126 44l-12 12" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M52 86h84a12 12 0 0 1 12 12v50l-14-10H52a12 12 0 0 1-12-12V98a12 12 0 0 1 12-12z" fill="#1b3a9c" />
      <path d="M58 104h70M58 118h44" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="40" cy="132" r="16" fill="#0a6b3d" />
      <path d="M33 132l5 5 9-10" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

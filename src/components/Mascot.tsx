/** Original "Offer Giraffe" mascot — friendly giraffe head holding a deal tag. Pure SVG, no assets. */
export function Mascot({ className, wink = false, tag = true }: { className?: string; wink?: boolean; tag?: boolean }) {
  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden="true">
      {/* neck */}
      <path d="M44 96 L40 140 H80 L76 96 Z" fill="#F5A623" />
      <circle cx="52" cy="118" r="5" fill="#B5651D" />
      <circle cx="68" cy="130" r="4" fill="#B5651D" />
      {/* ossicones */}
      <rect x="40" y="10" width="7" height="22" rx="3.5" fill="#E8961A" />
      <rect x="73" y="10" width="7" height="22" rx="3.5" fill="#E8961A" />
      <circle cx="43.5" cy="10" r="7" fill="#8A4B12" />
      <circle cx="76.5" cy="10" r="7" fill="#8A4B12" />
      {/* ears */}
      <ellipse cx="22" cy="44" rx="15" ry="8" transform="rotate(-25 22 44)" fill="#F5A623" />
      <ellipse cx="22" cy="44" rx="8" ry="4" transform="rotate(-25 22 44)" fill="#FFC8A8" />
      <ellipse cx="98" cy="44" rx="15" ry="8" transform="rotate(25 98 44)" fill="#F5A623" />
      <ellipse cx="98" cy="44" rx="8" ry="4" transform="rotate(25 98 44)" fill="#FFC8A8" />
      {/* head */}
      <ellipse cx="60" cy="56" rx="34" ry="32" fill="#F5A623" />
      <path d="M36 40 q6 -8 14 -2 q-2 8 -10 8 q-6 0 -4 -6Z" fill="#B5651D" />
      <path d="M78 34 q8 -2 10 6 q-6 6 -12 2 q-2 -4 2 -8Z" fill="#B5651D" />
      <circle cx="86" cy="62" r="4" fill="#B5651D" />
      {/* snout */}
      <ellipse cx="60" cy="80" rx="27" ry="19" fill="#FFE2B8" />
      <ellipse cx="51" cy="76" rx="3" ry="2.2" fill="#8A4B12" />
      <ellipse cx="69" cy="76" rx="3" ry="2.2" fill="#8A4B12" />
      <path d="M48 86 q12 10 24 0" stroke="#8A4B12" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* eyes */}
      {wink ? (
        <path d="M40 54 q6 -5 12 0" stroke="#1A1A22" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="46" cy="54" r="7" fill="#fff" />
          <circle cx="47.5" cy="55" r="4" fill="#1A1A22" />
          <circle cx="49" cy="53.5" r="1.4" fill="#fff" />
        </>
      )}
      <circle cx="74" cy="54" r="7" fill="#fff" />
      <circle cx="72.5" cy="55" r="4" fill="#1A1A22" />
      <circle cx="74" cy="53.5" r="1.4" fill="#fff" />
      {/* cheeks */}
      <ellipse cx="34" cy="70" rx="5" ry="3" fill="#FF7A5A" opacity="0.55" />
      <ellipse cx="86" cy="72" rx="5" ry="3" fill="#FF7A5A" opacity="0.55" />
      {tag && (
        <g transform="rotate(-14 98 108)">
          <path d="M84 96 h26 a4 4 0 0 1 4 4 v18 a4 4 0 0 1 -4 4 h-26 l-9 -13 Z" fill="#E3262F" />
          <circle cx="82" cy="109" r="2.4" fill="#fff" />
          <text x="98" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff" fontFamily="system-ui, sans-serif">%</text>
        </g>
      )}
    </svg>
  );
}

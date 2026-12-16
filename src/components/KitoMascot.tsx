interface KitoMascotProps {
  size?: number;
  variant?: 'badge' | 'investigator';
  className?: string;
}

/**
 * Maskot KITO: berang-berang ramah bergaya Go Gopher memakai helm konstruksi
 * dan membawa toolbox/kunci pas dengan palet resmi Solvio.AI.
 */
export function KitoMascot({
  size = 40,
  variant = 'badge',
  className = '',
}: KitoMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Beaver tail */}
      <ellipse
        cx="49"
        cy="49"
        rx="8"
        ry="5"
        transform="rotate(-24 49 49)"
        fill="#475569"
        stroke="#1E242B"
        strokeWidth="2.2"
      />
      <path d="M46 49 L52 46" stroke="#1E242B" strokeWidth="1.4" strokeLinecap="round" />

      {/* Ears */}
      <circle cx="20" cy="20" r="4.5" fill="#B57644" stroke="#1E242B" strokeWidth="2.2" />
      <circle cx="20" cy="20" r="2" fill="#F6E8D5" />
      <circle cx="44" cy="20" r="4.5" fill="#B57644" stroke="#1E242B" strokeWidth="2.2" />
      <circle cx="44" cy="20" r="2" fill="#F6E8D5" />

      {/* Rounded Gopher-style body */}
      <path
        d="M17 31C17 21 23.5 16 32 16C40.5 16 47 21 47 31V46C47 51.5 42.5 55 32 55C21.5 55 17 51.5 17 46V31Z"
        fill="#B57644"
        stroke="#1E242B"
        strokeWidth="2.4"
      />

      {/* Work vest */}
      <path
        d="M17.5 38H46.5V46C46.5 51.2 42 54.5 32 54.5C22 54.5 17.5 51.2 17.5 46V38Z"
        fill="#1D6F63"
        stroke="#1E242B"
        strokeWidth="2.2"
      />
      {/* Vest pocket stripe */}
      <path d="M23 43H29" stroke="#F6E8D5" strokeWidth="2" strokeLinecap="round" />

      {/* Cream belly patch */}
      <ellipse cx="32" cy="45" rx="7.5" ry="7.5" fill="#F6E8D5" stroke="#1E242B" strokeWidth="1.8" />

      {/* Construction helmet */}
      <path
        d="M16.5 22C16.5 13.5 23.2 8.5 32 8.5C40.8 8.5 47.5 13.5 47.5 22H16.5Z"
        fill="#F5B82E"
        stroke="#1E242B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M27.5 9.2C28.8 8.7 30.4 8.5 32 8.5C33.6 8.5 35.2 8.7 36.5 9.2V21.5H27.5V9.2Z"
        fill="#F27D26"
        stroke="#1E242B"
        strokeWidth="1.8"
      />
      {/* Helmet brim */}
      <rect
        x="14"
        y="20.5"
        width="36"
        height="4"
        rx="2"
        fill="#F27D26"
        stroke="#1E242B"
        strokeWidth="2"
      />

      {/* Gopher-style big expressive eyes */}
      <circle cx="25.5" cy="29.5" r="4.2" fill="#FFFFFF" stroke="#1E242B" strokeWidth="2" />
      <circle cx="38.5" cy="29.5" r="4.2" fill="#FFFFFF" stroke="#1E242B" strokeWidth="2" />
      <circle cx="26.4" cy="29.5" r="1.8" fill="#1E242B" />
      <circle cx="39.4" cy="29.5" r="1.8" fill="#1E242B" />

      {/* Cream muzzle + beaver teeth + nose */}
      <ellipse cx="32" cy="35.5" rx="7.2" ry="4.5" fill="#F6E8D5" stroke="#1E242B" strokeWidth="1.8" />
      <rect
        x="29.7"
        y="37.2"
        width="4.6"
        height="3.2"
        rx="0.8"
        fill="#FFFFFF"
        stroke="#1E242B"
        strokeWidth="1.5"
      />
      <line x1="32" y1="37.2" x2="32" y2="40.4" stroke="#1E242B" strokeWidth="1.3" />
      <ellipse cx="32" cy="33.8" rx="2.6" ry="1.8" fill="#1E242B" />

      {/* Toolbox / Wrench */}
      {variant === 'investigator' ? (
        <g>
          <rect
            x="43"
            y="42"
            width="15"
            height="11"
            rx="2"
            fill="#475569"
            stroke="#1E242B"
            strokeWidth="2"
          />
          <path
            d="M47 42V39.5C47 38.7 47.7 38 48.5 38H52.5C53.3 38 54 38.7 54 39.5V42"
            stroke="#1E242B"
            strokeWidth="2"
          />
          <rect x="48.5" y="45.5" width="4" height="2.5" rx="0.5" fill="#F5B82E" />
        </g>
      ) : (
        <g>
          <rect
            x="44"
            y="43.5"
            width="13"
            height="9.5"
            rx="1.8"
            fill="#475569"
            stroke="#1E242B"
            strokeWidth="2"
          />
          <rect x="48" y="41" width="5" height="2.5" rx="0.8" fill="#F5B82E" stroke="#1E242B" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

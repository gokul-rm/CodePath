import React from 'react'

export function Brand() {
  return (
    <div className="brand">
      <svg
        width="35"
        height="33"
        viewBox="0 0 40 36"
        aria-hidden="true"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="4.2"
      >
        <path stroke="currentColor" d="M11 9 3 18l8 9M29 9l8 9-8 9" />
        <path stroke="#ff9e12" d="m23.5 4-7 28" />
      </svg>
      CodePath
    </div>
  )
}

export default function Desk() {
  const ink = '#28261f',
    cream = '#fffdf7',
    sun = '#ffad22'
  return (
    <svg className="desk" viewBox="0 0 490 228" fill="none" aria-hidden="true">
      <defs>
        <pattern id="squares" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" stroke="#c08837" strokeOpacity=".22" strokeWidth="1.1" />
        </pattern>
        <pattern
          id="hatch"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(28)"
        >
          <path d="M0 0v5" stroke="#332712" strokeWidth="1.4" />
        </pattern>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".35" stopColor="white" />
        </linearGradient>
        <mask id="gridmask">
          <rect width="490" height="230" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="490" height="230" fill="url(#squares)" mask="url(#gridmask)" />
      <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M17 176q59 24 74-15c10-30-29-32-24-9q6 23 52 7"
          strokeDasharray="5 7"
          strokeWidth="1.7"
        />
        <g transform="translate(128 36) rotate(-10 95 79)">
          <rect x="8" y="9" width="178" height="155" rx="10" fill="url(#hatch)" stroke="none" />
          <rect x="2" y="4" width="178" height="155" rx="9" fill={sun} />
          <rect x="0" y="0" width="176" height="153" rx="9" fill={cream} />
          <path d="M88 6v141M92 5v142" stroke="#ddcfb4" strokeWidth="1.4" />
          <path d="M4 2q35-9 85 1 39-8 82-3l3 144q-37-5-85 3-43-10-89-4Z" fill={cream} />
          <path d="M89 4v142M93 5v138" strokeWidth="1.2" />
          <path
            d="M104 24h44M104 36h28M104 47h47M104 57h32M26 97h46M24 108h37M24 119h44"
            strokeWidth="2"
            stroke="#afa48e"
          />
          <path d="M24 44l14-11m-14 11 14 12m29-22 12 12-13 11" strokeWidth="4.3" />
          <path d="m57 27-11 36" stroke="#ef9515" strokeWidth="5.4" />
          <path d="M30 75q25-5 37 0" strokeWidth="2" />
          <path d="M128 80v13l-14 17m14-17 17 18" strokeWidth="2" />
          {[
            [128, 79],
            [113, 114],
            [146, 114],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="7.5" fill={sun} />
          ))}
          <path d="M27 145v23l8-7 7 7v-23Z" fill={sun} />
        </g>
        <g transform="translate(345 84) rotate(30)">
          <rect x="5" y="2" width="14" height="118" rx="3" fill="url(#hatch)" stroke="none" />
          <path d="M0 7h15v102l-7 20-8-20Z" fill={sun} />
          <path d="M0 17h15M5 19v87" strokeWidth="1.6" />
          <path d="M0 109l5-3 5 3 5-2-7 22Z" fill={cream} />
          <path d="M5 121h6l-3 8Z" fill={ink} />
          <rect width="15" height="13" rx="3" fill={cream} />
        </g>
        <g transform="translate(412 76) rotate(17)">
          <ellipse cx="8" cy="11" rx="49" ry="46" fill="url(#hatch)" stroke="none" />
          <ellipse cy="4" rx="48" ry="45" fill="#f2d8aa" />
          <ellipse rx="48" ry="44" fill={cream} />
          <ellipse rx="38" ry="35" fill="none" stroke="#c9ae7e" strokeWidth="1.5" />
          <path d="M29-11C68-19 68 14 29 9" strokeWidth="12" />
          <path d="M29-11C68-19 68 14 29 9" strokeWidth="7" stroke={sun} />
          <circle cy="-3" r="33" fill={sun} />
          <circle cy="-8" r="32" fill={cream} />
          <circle cy="-8" r="26.5" fill="#3f2c1b" />
          <path d="M-18-17q4-10 18-11M-21-10v3" stroke="#fff4db" strokeWidth="3" />
        </g>
        <path d="M86 63l12 5m-4-23 11 12m4-22 5 14M387 164h24m-12-12v24M438 158v12m-6-6h12" />
        <path
          d="M332 19q1 15 13 15-13 1-13 15-2-14-13-15 12-1 13-15ZM93 98q1 11 10 11-9 1-10 12-1-11-10-12 10-1 10-11Z"
          fill={sun}
          strokeWidth="1.8"
        />
      </g>
    </svg>
  )
}

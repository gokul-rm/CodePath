import React from 'react'

// A small landscape built from layered ridges. Every copy gets independent SVG IDs.
export default function Ridge() {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '')
  const ref = (name) => 'url(#' + id + name + ')'
  const trees = (n, x, y, scale) =>
    Array.from({ length: n }, (_, i) => {
      const height = scale * (0.34 + 0.63 * Math.abs(Math.sin(79 * i + 45)))
      return (
        <use
          key={i}
          href={'#' + id + 'fir'}
          transform={'translate(' + (x + i * 7) + ' ' + y(i) + ') scale(' + height + ')'}
        />
      )
    })
  return (
    <svg
      className="ridge"
      aria-hidden="true"
      viewBox="0 0 600 230"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor="#302d30" />
          <stop offset=".58" stopColor="#a46540" />
          <stop offset="1" stopColor="#f0a348" />
        </linearGradient>
        <radialGradient id={id + 'glow'}>
          <stop stopColor="#ffbe61" stopOpacity=".8" />
          <stop offset="1" stopColor="#ff962e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + 'sun'} x2="0" y2="1">
          <stop stopColor="#ffe4a2" />
          <stop offset="1" stopColor="#fc952e" />
        </linearGradient>
        <path
          id={id + 'fir'}
          d="M0-58 -3-46 -1-47 -6-37 -3-38 -9-28 -5-30 -12-18 -7-20 -14-9 -6-11 -16-3 -1-6 -1 2 1 2 1-6 14-2 8-10 13-8 6-20 10-18 4-30 8-28 3-39 6-37 1-48 3-46Z"
        />
        <pattern id={id + 'texture'} width="11" height="13" patternUnits="userSpaceOnUse">
          <path stroke="#ffe4a7" strokeWidth=".8" d="M1 3h1m3 5h1m2-6h1m-7 9h1" />
          <path stroke="#241f1e" d="M2 6h1m4 3h1M9 5h1M5 1h1" />
        </pattern>
      </defs>
      <path fill={ref('sky')} d="M0 0H600V230H0Z" />
      <ellipse cx="423" cy="121" rx="230" ry="173" fill={ref('glow')} />
      <circle cx="417" cy="109" r="61" fill={ref('sun')} />
      <g opacity=".78" fill="#ffe2aa">
        {[151, 187, 245, 298, 348, 406, 476, 510, 584, 366, 231, 565].map((x, i) => (
          <circle key={i} cx={x} cy={11 + ((i * 43) % 72)} r={i % 3 === 0 ? 1.4 : 0.8} />
        ))}
      </g>
      <path
        d="M228 86q7-1 11 5 3-7 13-8m20-14q8 0 12 6 5-8 14-8m-24 31q6 0 9 5 3-5 10-6"
        fill="none"
        stroke="#332725"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        fill="#ae6238"
        d="M0 123 87 152 175 126 205 138 309 99 323 107 334 106 384 128 414 119 438 126 496 94 532 102 600 77V230H0Z"
      />
      <path
        fill="#78412e"
        d="M0 144 75 163 169 142 208 126 238 135 248 133 278 150 338 129 360 134 415 150 447 134 509 119 550 86 568 88 600 65V230H0Z"
      />
      <path
        fill="#512e26"
        d="M0 102 107 115 217 171 290 153 356 171 414 156 431 158 476 140 518 133 600 86V230H0Z"
      />
      <g fill="#332525">
        {trees(49, 270, (i) => 196 - i * 1.65 + 4 * Math.sin(i * 0.23), 0.27)}
        <path d="M0 174 200 187 270 194Q394 164 468 145T600 106V230H0Z" />
      </g>
      <g fill="#201f21">
        {trees(38, 337, (i) => 226 - i * 2.4, 0.61)}
        <path d="M0 205 346 222 600 129V230H0Z" />
      </g>
      <g fill="#111618">
        {trees(20, 480, (i) => 228 - i * 3.4, 1.17)}
        <use href={'#' + id + 'fir'} transform="translate(565 184) scale(2.26)" />
        <use href={'#' + id + 'fir'} transform="translate(527 201) scale(1.66)" />
        <path d="M0 139 137 155 247 177 340 214 407 230H0ZM440 230 600 155V230Z" />
      </g>
      <rect width="600" height="230" fill={ref('texture')} opacity=".12" />
    </svg>
  )
}

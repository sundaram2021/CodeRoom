export function MissionArt() {
  return (
    <svg viewBox="0 0 150 85" aria-hidden="true" className="mission-art">
      <circle cx="106" cy="36" r="34" fill="#ffce83" opacity=".06" />
      <circle cx="106" cy="36" r="25" fill="#ffd78d" opacity=".12" />
      <circle cx="106" cy="36" r="18" fill="#ffd78d" />
      <path d="m12 85 38-34 15 8 21-24 30 25 39-35v66Z" fill="#35716b" />
      <path d="m21 85 41-22 12 4 27-25 18 15 33-18v55Z" fill="#22504e" />
      <path d="m5 85 55-13 28-13 68 13v13Z" fill="#143b37" />
      <path d="M43 85q-5-7 28-12t12-12" stroke="#9ce3b7" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
      {[
        [117, 68, 18],
        [131, 78, 28],
        [143, 75, 40],
        [64, 66, 14],
        [39, 75, 10],
      ].map(([x, y, h]) => (
        <path
          key={x}
          fill="#0e302d"
          transform={'translate(' + x + ' ' + y + ') scale(' + h / 20 + ')'}
          d="M0-20 6-8H3L9 0H-9l6-8h-3Z"
        />
      ))}
      <path d="M83 60V22" stroke="#deeece" strokeWidth="2" />
      <path d="M84 23q6-4 12-1t9-1v13q-6 4-11 1t-10 1" fill="#66f7b8" />
      <g fill="#fff1b2">
        <path d="M62 15v8m-4-4h8" stroke="#fff1b2" strokeWidth="1.2" />
        <circle cx="37" cy="33" r="1" />
        <circle cx="135" cy="16" r="1" />
      </g>
    </svg>
  )
}

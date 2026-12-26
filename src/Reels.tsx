/** A cassette window. Tape winds from the left reel to the right as `done` approaches `total`. */
export function Reels({ done, total, spin }: { done: number; total: number; spin?: boolean }) {
  const p = Math.min(1, done / total), full = 27, empty = 13
  // Equal tape area on both reels together, as on a real cassette
  const r = (share: number) => Math.sqrt(empty ** 2 + share * (full ** 2 - empty ** 2))
  return (
    <svg className={spin ? 'reels spin' : 'reels'} viewBox="0 0 160 60" aria-hidden="true">
      <rect width="160" height="60" rx="7" className="window" />
      {[[42, r(1 - p)], [118, r(p)]].map(([x, radius]) => (
        <g key={x} transform={`translate(${x} 30)`}>
          <circle r={radius} className="wound" />
          <g className="hub"><circle r="9.500" />{[0, 60, 120].map(a => <rect key={a} x="-1.200" y="-9.500" width="2.400" height="19" transform={`rotate(${a})`} />)}<circle r="4.500" className="hole" /></g>
        </g>
      ))}
    </svg>
  )
}

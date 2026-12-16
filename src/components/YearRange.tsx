'use client'

const MIN = 2025
const MAX = 2100
const STEP = 5

/** 시작·끝 연도 이중 슬라이더 — 5년 단위, 두 손잡이는 최소 5년 간격 */
export default function YearRange({ value, onChange, label = '연도' }: {
  value: [number, number]
  onChange: (v: [number, number]) => void
  label?: string
}) {
  const [a, b] = value
  const pct = (y: number) => ((y - MIN) / (MAX - MIN)) * 100
  return (
    <div className="year-range">
      <span className="yr-label">{label}</span>
      <div className="yr-track">
        <div className="yr-rail" />
        <div className="yr-fill" style={{ left: `${pct(a)}%`, right: `${100 - pct(b)}%` }} />
        <input
          type="range" min={MIN} max={MAX} step={STEP} value={a} aria-label="시작 연도"
          onChange={(e) => onChange([Math.min(Number(e.target.value), b - STEP), b])}
        />
        <input
          type="range" min={MIN} max={MAX} step={STEP} value={b} aria-label="끝 연도"
          onChange={(e) => onChange([a, Math.max(Number(e.target.value), a + STEP)])}
        />
      </div>
      <span className="yr-value">{a} ~ {b}</span>
    </div>
  )
}

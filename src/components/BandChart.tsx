'use client'
import { useState } from 'react'
import { scaleLinear } from 'd3-scale'
import { area, line, curveMonotoneX } from 'd3-shape'
import { fmtCompact, fmtFull } from '@/lib/format'
import ChartTooltip, { type TooltipState } from './ChartTooltip'

export interface BandPoint { year: number; mean: number | null; p05?: number; p95?: number }
export interface Series { key: string; label: string; color: string; dash?: string; points: BandPoint[] }

interface Props {
  series: Series[]
  range: [number, number]
  unitLabel: string
  svgId: string
  ariaLabel: string
  /** 툴팁 첫 줄 (예: "기후변화 피해비용 (조 원)") */
  valueTitle?: string
  height?: number
  /** viewBox 너비 — 좁은 곳에 넣을 때 줄여야 글자가 작아지지 않는다 */
  width?: number
  /** 툴팁에서 값 이름 (계열이 하나일 때) */
  meanLabel?: string
  /** 그래프 바로 아래(범례 열 제외)에 붙일 요소 — 연도 슬라이더 */
  footer?: React.ReactNode
  /** 오른쪽 범례 표시 여부 — 좁은 곳(지역 상세)에서는 끈다 */
  legend?: boolean
}

const MARGIN = { top: 34, right: 18, bottom: 36, left: 64 }
type Pt = BandPoint & { mean: number }
const MAX_BAND_ROWS = 9

/**
 * 연도별 평균(실선)과 5~95 백분위(음영)를 겹쳐 그리는 공용 차트.
 * 피해비용(조건별)·시나리오(지역별)·지역 상세가 함께 쓴다. 모든 계열이 한 세로축을 공유한다.
 */
export default function BandChart({ series, range, unitLabel, svgId, ariaLabel, valueTitle, height = 420, width: W = 920, meanLabel = '평균값', legend = true, footer }: Props) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const [hoverYear, setHoverYear] = useState<number | null>(null)

  const [y0, y1] = range
  const visible = series
    .map((s) => ({ ...s, points: s.points.filter((p): p is Pt => p.mean !== null && p.year >= y0 && p.year <= y1).sort((a, b) => a.year - b.year) }))
    .filter((s) => s.points.length > 0)
  if (visible.length === 0) return <div className="empty-state">해당 조건의 데이터가 없습니다</div>

  const H = height
  const innerW = W - MARGIN.left - MARGIN.right
  const innerH = H - MARGIN.top - MARGIN.bottom
  const all = visible.flatMap((s) => s.points)
  const lo = Math.min(0, ...all.map((p) => p.p05 ?? p.mean))
  const hi = Math.max(...all.map((p) => p.p95 ?? p.mean))
  const xMin = Math.min(...all.map((p) => p.year)), xMax = Math.max(...all.map((p) => p.year))
  const x = scaleLinear().domain([xMin, xMax === xMin ? xMin + 5 : xMax]).range([0, innerW])
  const y = scaleLinear().domain([lo, hi]).nice().range([innerH, 0])
  const years = [...new Set(all.map((p) => p.year))].sort((a, b) => a - b)
  const xTicks = years.filter((yr) => years.length <= 8 || yr === xMin || (yr % 10 === 0 && yr - xMin >= 10))
  const bandOpacity = visible.length > 6 ? 0.06 : visible.length > 2 ? 0.1 : 0.18

  const bandPath = area<Pt>().x((d) => x(d.year)).y0((d) => y(d.p05!)).y1((d) => y(d.p95!)).curve(curveMonotoneX)
  const meanPath = line<Pt>().x((d) => x(d.year)).y((d) => y(d.mean)).curve(curveMonotoneX)
  const hasBand = all.some((p) => p.p05 !== undefined)

  function onMove(e: React.MouseEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const yr = x.invert(((e.clientX - rect.left) / rect.width) * innerW)
    const year = years.reduce((best, v) => (Math.abs(v - yr) < Math.abs(best - yr) ? v : best), years[0])
    setHoverYear(year)
    const rows: [string, string][] = []
    const at = visible.map((s) => [s, s.points.find((p) => p.year === year)] as const).filter(([, p]) => p)
    if (at.length === 1) {
      const p = at[0][1]!
      rows.push([meanLabel, fmtFull(p.mean)])
      if (p.p05 !== undefined) rows.push(['백분위 5~95%', `${fmtFull(p.p05)} ~ ${fmtFull(p.p95!)}`])
    } else {
      // 계열이 많으면(예: 전체 27개) 구간까지 넣으면 툴팁이 화면보다 길어진다 → 평균값만
      const withBand = hasBand && at.length <= MAX_BAND_ROWS
      at.forEach(([s, p]) => rows.push([s.label, withBand ? `${fmtFull(p!.mean)} (${fmtFull(p!.p05!)} ~ ${fmtFull(p!.p95!)})` : fmtFull(p!.mean)]))
    }
    const many = at.length > MAX_BAND_ROWS
    setTooltip({
      x: e.clientX, y: e.clientY, title: `${year}년`,
      note: [valueTitle, at.length > 1 && hasBand ? (many ? '평균값 (구간은 조건을 줄이면 표시)' : '평균값 (백분위 5~95%)') : ''].filter(Boolean).join(' · ') || undefined,
      rows,
    })
  }

  return (
    <div className={legend ? 'section-body' : undefined}>
      <div>
        <svg id={svgId} className="chart-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMinYMid meet" role="img" aria-label={ariaLabel}>
          <rect width={W} height={H} fill="var(--bg)" />
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {y.ticks(6).map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x1={0} x2={innerW} stroke="var(--chart-grid)" />
                <text x={-10} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--ink-muted)">{fmtCompact(t)}</text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={t} x={x(t)} y={innerH + 24} textAnchor="middle" fontSize={11.5} fill="var(--ink-muted)">{t}</text>
            ))}
            {lo < 0 && <line x1={0} x2={innerW} y1={y(0)} y2={y(0)} stroke="var(--ink-muted)" />}
            <text x={-MARGIN.left + 6} y={-14} fontSize={11} fill="var(--ink-secondary)">{unitLabel}</text>

            {visible.map((s) => s.points[0].p05 !== undefined && (
              <path key={`b-${s.key}`} d={bandPath(s.points) ?? undefined} fill={s.color} fillOpacity={bandOpacity} />
            ))}
            {visible.map((s) => (
              <path key={`l-${s.key}`} d={meanPath(s.points) ?? undefined} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash || undefined} />
            ))}

            {hoverYear !== null && (
              <line x1={x(hoverYear)} x2={x(hoverYear)} y1={0} y2={innerH} stroke="var(--ink-muted)" strokeDasharray="3 3" />
            )}
            <rect
              x={0} y={0} width={innerW} height={innerH} fill="transparent"
              onMouseMove={onMove}
              onMouseLeave={() => { setHoverYear(null); setTooltip(null) }}
            />
            <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke="var(--border)" />
          </g>
        </svg>
        {footer}
      </div>

      {legend && (
        <div className="side-panel">
          <div className="legend" style={{ maxHeight: 380, overflowY: 'auto' }}>
            {visible.length > 1 && visible.map((s) => (
              <div className="legend-row" key={s.key}>
                <svg width={22} height={10} aria-hidden="true"><line x1={0} x2={22} y1={5} y2={5} stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dash || undefined} /></svg>
                <span>{s.label}</span>
              </div>
            ))}
            {visible.length > 1 && <div style={{ height: 6 }} />}
            {hasBand && (
              <div className="legend-row">
                <span className="swatch" style={{ background: visible.length > 1 ? 'var(--ink-muted)' : visible[0].color, opacity: 0.3 }} />
                <span>음영 = 백분위 5~95%</span>
              </div>
            )}
            <div className="legend-row">
              <svg width={22} height={10} aria-hidden="true"><line x1={0} x2={22} y1={5} y2={5} stroke={visible.length > 1 ? 'var(--ink-muted)' : visible[0].color} strokeWidth={2.5} /></svg>
              <span>실선 = 평균값</span>
            </div>
          </div>
        </div>
      )}

      <ChartTooltip tooltip={tooltip} />
    </div>
  )
}

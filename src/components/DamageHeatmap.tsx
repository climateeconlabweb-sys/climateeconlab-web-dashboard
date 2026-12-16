'use client'
import { useState } from 'react'
import { MODELS, type DamageRow, type Model } from '@/lib/types'
import { quantileThresholds, binIndex } from '@/lib/stats'
import { fmtCompact, fmtFull } from '@/lib/format'
import { MODEL_COLOR } from '@/lib/colors'
import ChartTooltip, { type TooltipState } from './ChartTooltip'

const W = 920
const comboLabel = (r: { model: Model; ecs: number; dr: number }) => `${r.model} ${r.ecs}℃ ${r.dr}%`
const comboOrder = (r: DamageRow, s: DamageRow) =>
  MODELS.indexOf(r.model) - MODELS.indexOf(s.model) || r.ecs - s.ecs || r.dr - s.dr

/** 기후변화 피해비용 히트맵 — 행 = 선택한 조건(모형·민감도·할인율), 열 = 연도, 색 = 평균값 구간 */
export default function DamageHeatmap({ rows, unitLabel, svgId }: { rows: DamageRow[]; unitLabel: string; svgId: string }) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  if (rows.length === 0) return <div className="empty-state">해당 조건의 데이터가 없습니다</div>

  const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => a - b)
  const combos = [...new Map(rows.map((r) => [comboLabel(r), r])).values()].sort(comboOrder)
  const thresholds = quantileThresholds(rows.map((r) => r.mean), 7)
  // 조건이 적을수록 칸을 키워 한 줄짜리도 잘 보이게
  const RH = combos.length <= 3 ? 34 : combos.length <= 9 ? 22 : 15
  // 오른쪽 여백에 세로 범례 (다른 차트들과 같은 자리, 그림 다운로드에도 포함되도록 SVG 안에 그린다)
  const ML = 134, MT = 22, MR = 132
  const CW = (W - ML - MR) / years.length
  const bins = thresholds.length + 1
  const LEGEND_ROW = 17
  const H = MT + Math.max(combos.length * RH, 18 + bins * LEGEND_ROW) + 8
  const cell = new Map(rows.map((r) => [`${comboLabel(r)}|${r.year}`, r.mean]))
  const labelEvery = years.length > 10 ? 2 : 1
  const groups = MODELS.map((m) => {
    const idxs = combos.map((c, i) => [c, i] as const).filter(([c]) => c.model === m).map(([, i]) => i)
    return idxs.length ? { m, start: idxs[0], end: idxs[idxs.length - 1] } : null
  }).filter(Boolean) as { m: Model; start: number; end: number }[]
  const ecsGroups: { key: string; ecs: number; start: number; end: number }[] = []
  combos.forEach((c, i) => {
    const last = ecsGroups[ecsGroups.length - 1]
    if (last && last.key === `${c.model}|${c.ecs}`) last.end = i
    else ecsGroups.push({ key: `${c.model}|${c.ecs}`, ecs: c.ecs, start: i, end: i })
  })
  const binLabel = (i: number) =>
    i === 0 ? `${fmtCompact(thresholds[0])} 미만`
      : i === bins - 1 ? `${fmtCompact(thresholds[i - 1])} 이상`
        : `${fmtCompact(thresholds[i - 1])} ~ ${fmtCompact(thresholds[i])}`

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg id={svgId} className="chart-svg" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 680, maxHeight: 'none' }} role="img" aria-label="기후변화 피해비용 히트맵" onMouseLeave={() => setTooltip(null)}>
        <rect width={W} height={H} fill="var(--bg)" />
        <g fontSize={9} fill="var(--ink-muted)">
          <text x={8} y={14}>모형</text>
          <text x={96} y={14} textAnchor="end">민감도</text>
          <text x={ML - 8} y={14} textAnchor="end">할인율</text>
        </g>
        {years.map((yr, i) => i % labelEvery === 0 && (
          <text key={yr} x={ML + i * CW + CW / 2} y={14} textAnchor="middle" fontSize={10.5} fill="var(--ink-secondary)">{yr}</text>
        ))}
        {groups.map((g) => (
          <g key={g.m}>
            {g.start > 0 && <line x1={0} x2={W - MR} y1={MT + g.start * RH - 0.5} y2={MT + g.start * RH - 0.5} stroke="var(--border)" />}
            <text x={8} y={MT + ((g.start + g.end + 1) / 2) * RH} dy="0.32em" fontSize={11.5} fontWeight={700} fill="var(--ink)">{g.m}</text>
            <rect x={0} y={MT + g.start * RH + 2} width={3} height={(g.end - g.start + 1) * RH - 4} rx={1.5} fill={MODEL_COLOR[g.m]} />
          </g>
        ))}
        {ecsGroups.map((g) => (
          <g key={g.key}>
            {g.start > 0 && <line x1={62} x2={W - MR} y1={MT + g.start * RH - 0.5} y2={MT + g.start * RH - 0.5} stroke="var(--chart-grid)" />}
            <text x={96} y={MT + ((g.start + g.end + 1) / 2) * RH} dy="0.32em" textAnchor="end" fontSize={10.5} fill="var(--ink-secondary)">{g.ecs}℃</text>
          </g>
        ))}
        {combos.map((r, ri) => (
          <g key={comboLabel(r)}>
            <text x={ML - 8} y={MT + ri * RH + RH / 2} dy="0.32em" textAnchor="end" fontSize={10.5} fill="var(--ink-secondary)">{r.dr}%</text>
            {years.map((yr, ci) => {
              const v = cell.get(`${comboLabel(r)}|${yr}`)
              if (v === undefined) return null
              return (
                <rect
                  key={yr}
                  x={ML + ci * CW} y={MT + ri * RH} width={CW - 1} height={RH - 1}
                  fill={`var(--map-${binIndex(v, thresholds) + 1})`}
                  onMouseMove={(e) => setTooltip({
                    x: e.clientX, y: e.clientY,
                    title: `${yr}년 · ${r.model} · 기후민감도 ${r.ecs}℃ · 할인율 ${r.dr}%`,
                    rows: [['평균값', `${fmtFull(v)} ${unitLabel}`]],
                  })}
                />
              )
            })}
          </g>
        ))}
        {/* 색 구간 범례 — 오른쪽 세로 */}
        <g transform={`translate(${W - MR + 20},${MT})`} fontSize={10.5}>
          <text y={4} fill="var(--ink-secondary)" fontWeight={600}>평균값 ({unitLabel})</text>
          {Array.from({ length: bins }, (_, i) => (
            <g key={i} transform={`translate(0,${14 + i * LEGEND_ROW})`}>
              <rect width={12} height={12} rx={2} fill={`var(--map-${i + 1})`} />
              <text x={18} y={6} dy="0.32em" fill="var(--ink-secondary)">{binLabel(i)}</text>
            </g>
          ))}
        </g>
      </svg>
      <ChartTooltip tooltip={tooltip} />
    </div>
  )
}

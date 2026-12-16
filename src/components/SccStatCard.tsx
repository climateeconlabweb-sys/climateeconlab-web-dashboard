'use client'
import { MODELS, type SccRow, type FxInfo } from '@/lib/types'
import type { FilterState } from '@/lib/filter'
import { fmtFull } from '@/lib/format'
import { MODEL_COLOR } from '@/lib/colors'

interface Props {
  rows: SccRow[]
  filter: FilterState
  fx: FxInfo
  /** 원화 표시 단위 (천 원/tCO₂eq) */
  unitLabel: string
  usdLabel: string
  /** 원화 단위 값 → 달러 환산 계수 (× perUsd ÷ 환율) */
  perUsd: number
}

/**
 * SCC 대표값 — 모형별로 "선택한 조건들의 평균값(mean)을 다시 평균 낸 값" (연구소 요청 2026-12-08).
 * 예: RICE · 2.6℃ · 할인율 전체 → RICE/2.6℃/2%, 2.5%, 3% 세 평균값의 평균.
 */
export default function SccStatCard({ rows, filter, fx, unitLabel, usdLabel, perUsd }: Props) {
  if (rows.length === 0) return null
  const usd = filter.currency === 'USD'
  const conv = (v: number) => (usd ? (v * perUsd) / fx.rate : v)
  const perModel = MODELS
    .map((m) => ({ m, rs: rows.filter((r) => r.model === m) }))
    .filter(({ rs }) => rs.length > 0)
    .map(({ m, rs }) => ({ m, value: conv(rs.reduce((s, r) => s + r.mean, 0) / rs.length) }))
  const region = filter.region === 'KOR' ? '한국' : '전 세계'
  const drText = filter.dr === 'ALL' ? '할인율 2·2.5·3%' : `할인율 ${filter.dr}%`
  const ecsText = filter.ecs === 'ALL' ? 'ECS 2.6·3.3·4.1℃' : `ECS ${filter.ecs}℃`
  const n = rows.length / perModel.length

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', margin: '4px 0 20px', background: 'var(--bg)' }}>
      <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>탄소의 사회적 비용 (SCC) — {region} · 모형별 대표값</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 36px', margin: '10px 0 8px' }}>
        {perModel.map(({ m, value }) => (
          <div key={m}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
              <span className="swatch" style={{ background: MODEL_COLOR[m] }} />{m}
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
              {usd ? `$${value.toLocaleString('en-US', { maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 1 })}` : fmtFull(value)}
              <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink-secondary)', marginLeft: 4 }}>{usd ? usdLabel : unitLabel}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
        {n > 1 ? `${ecsText} · ${drText} — 조건 ${n}개 평균값(mean)의 평균` : `${ecsText} · ${drText}의 평균값(mean)`}
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
        적용 환율 {fx.rate.toLocaleString('ko-KR')}원/USD{fx.isFallback ? ' (기준 고정값)' : fx.asOf ? ` (${fx.asOf})` : ''}
      </div>
    </div>
  )
}

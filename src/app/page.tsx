'use client'
import { useState } from 'react'
import TopNav from '@/components/TopNav'
import FilterBar from '@/components/FilterBar'
import BandChart, { type Series } from '@/components/BandChart'
import DamageHeatmap from '@/components/DamageHeatmap'
import YearRange from '@/components/YearRange'
import DownloadMenu from '@/components/DownloadMenu'
import { excelFileName } from '@/lib/download'
import { UNIT_CONFIG } from '@/data/config'
import { DEFAULT_FILTER, matchRows, conditionText } from '@/lib/filter'
import { useDataset, availableModels } from '@/lib/dataset'
import { MODEL_COLOR } from '@/lib/colors'
import { MODELS, type DamageRow } from '@/lib/types'

// 같은 모형 안의 조건은 선 모양으로 나눈다 (실선·긴 점선·짧은 점선 순환).
// 정렬이 민감도→할인율 순이라 둘 다 "전체"면 할인율마다 같은 모양이 된다
const DASHES = ['', '7 4', '2 3']

/** 기후변화 피해비용 (시작 페이지) — 시간 추이 + 히트맵 */
export default function DamagePage() {
  const data = useDataset()
  const [filter, setFilter] = useState(DEFAULT_FILTER)
  const [range, setRange] = useState<[number, number]>([2025, 2100])
  const [heatRange, setHeatRange] = useState<[number, number]>([2025, 2100])
  const models = availableModels(data.korDamage, data.globalDamage)

  const rows = matchRows(filter.region === 'KOR' ? data.korDamage : data.globalDamage, filter)
  const usd = filter.currency === 'USD'
  const cv = usd ? UNIT_CONFIG.damage.perUsd / data.fx.rate : 1
  const display = usd ? rows.map((r) => ({ ...r, mean: r.mean * cv, p05: r.p05 * cv, p95: r.p95 * cv })) : rows
  const unit = usd ? UNIT_CONFIG.damage.usdLabel : UNIT_CONFIG.damage.label
  const regionLabel = filter.region === 'KOR' ? '한국' : '전 세계'

  const byCombo = new Map<string, DamageRow[]>()
  display.forEach((r) => { const k = `${r.model}|${r.ecs}|${r.dr}`; byCombo.set(k, [...(byCombo.get(k) ?? []), r]) })
  const series: Series[] = [...byCombo.entries()]
    .map(([key, points]) => ({ key, r: points[0], points }))
    .sort((a, b) => MODELS.indexOf(a.r.model) - MODELS.indexOf(b.r.model) || a.r.ecs - b.r.ecs || a.r.dr - b.r.dr)
    .map(({ key, r, points }, i, all) => ({
      key, points,
      label: `${r.model} · ${r.ecs}℃ · ${r.dr}%`,
      color: MODEL_COLOR[r.model],
      dash: DASHES[all.slice(0, i).filter((c) => c.r.model === r.model).length % DASHES.length],
    }))

  const inRange = (rs: DamageRow[], [a, b]: [number, number]) => rs.filter((r) => r.year >= a && r.year <= b)
  const fx = data.fx

  return (
    <main>
      <TopNav active="/" />
      <header className="page-head">
        <h1>기후변화 피해비용</h1>
        <p>통합평가모형을 통해 산정한 5년 단위 기후변화 피해비용</p>
      </header>
      <FilterBar value={filter} onChange={setFilter} models={models} />

      <section className="section chart-wrap" id="damage">
        <div className="section-head">
          <div>
            <h2>기후변화 피해비용 ({regionLabel})</h2>
            <p className="section-note">
              {conditionText(filter)} · 단위 {unit}
              {usd && ` · 적용 환율 ${fx.rate.toLocaleString('ko-KR')}원/USD${fx.isFallback ? ' (기준 고정값)' : fx.asOf ? ` (${fx.asOf})` : ''}`}
            </p>
          </div>
          <DownloadMenu svgId="damage-chart" imageName="기후변화_피해비용" excelRows={inRange(rows, range)} excelName={excelFileName('Damage', filter)} />
        </div>
        <BandChart
          series={series} range={range} unitLabel={unit} svgId="damage-chart"
          ariaLabel="연도별 기후변화 피해비용" valueTitle={`기후변화 피해비용 (${unit})`}
        />
        <div style={{ maxWidth: 'calc(100% - 304px)' }} className="range-under-chart">
          <YearRange value={range} onChange={setRange} />
        </div>
      </section>

      <section className="section chart-wrap" id="heatmap">
        <div className="section-head">
          <div>
            <h2>기후변화 피해비용 히트맵 ({regionLabel})</h2>
            <p className="section-note">{conditionText(filter)} · 조건·연도별 평균값 ({unit}) · 색이 진할수록 큰 값</p>
          </div>
          <DownloadMenu svgId="heatmap-chart" imageName="기후변화_피해비용_히트맵" excelRows={inRange(rows, heatRange)} excelName={excelFileName('Heatmap', filter)} />
        </div>
        <div style={{ maxWidth: 520, marginBottom: 14 }}>
          <YearRange value={heatRange} onChange={setHeatRange} />
        </div>
        <DamageHeatmap rows={inRange(display, heatRange)} unitLabel={unit} svgId="heatmap-chart" />
      </section>
    </main>
  )
}

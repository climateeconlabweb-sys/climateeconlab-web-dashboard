'use client'
import { useState } from 'react'
import TopNav from '@/components/TopNav'
import FilterBar from '@/components/FilterBar'
import SccStatCard from '@/components/SccStatCard'
import BoxPlotChart from '@/components/BoxPlotChart'
import DownloadMenu from '@/components/DownloadMenu'
import { excelFileName } from '@/lib/download'
import { UNIT_CONFIG } from '@/data/config'
import { matchRows, conditionText, type FilterState } from '@/lib/filter'
import { useDataset, availableModels } from '@/lib/dataset'

// 연구소 시안의 선택 상태 (한국 · 모형 전체 · 2.6℃ · 할인율 전체)
const SCC_DEFAULT: FilterState = { region: 'KOR', model: 'ALL', ecs: 2.6, dr: 'ALL', currency: 'KRW' }

/** 탄소의 사회적 비용 (SCC) — 모형별 대표값 + 상자그림 */
export default function SccPage() {
  const data = useDataset()
  const [filter, setFilter] = useState(SCC_DEFAULT)
  const models = availableModels(data.korScc, data.globalScc)

  const rows = matchRows(filter.region === 'KOR' ? data.korScc : data.globalScc, filter)
  const usd = filter.currency === 'USD'
  const cv = usd ? UNIT_CONFIG.scc.perUsd / data.fx.rate : 1
  const display = usd
    ? rows.map((r) => ({ ...r, mean: r.mean * cv, p05: r.p05 * cv, p25: r.p25 * cv, p50: r.p50 * cv, p75: r.p75 * cv, p95: r.p95 * cv }))
    : rows
  const unit = usd ? UNIT_CONFIG.scc.usdLabel : UNIT_CONFIG.scc.label

  return (
    <main>
      <TopNav active="/scc" />
      <header className="page-head">
        <h1>SCC — 탄소의 사회적 비용</h1>
        <p>통합평가모형을 통해 산정한 탄소의 사회적 비용 (2025년 기준)</p>
      </header>
      <FilterBar value={filter} onChange={setFilter} models={models} />

      <section className="section chart-wrap" id="scc">
        <div className="section-head">
          <div>
            <h2>탄소의 사회적 비용 ({filter.region === 'KOR' ? '한국' : '전 세계'})</h2>
            <p className="section-note">{conditionText(filter)} · 단위 {unit}</p>
          </div>
          <DownloadMenu svgId="scc-chart" imageName="SCC" excelRows={rows} excelName={excelFileName('SCC', filter)} />
        </div>
        <SccStatCard
          rows={rows} filter={filter} fx={data.fx}
          unitLabel={UNIT_CONFIG.scc.label} usdLabel={UNIT_CONFIG.scc.usdLabel} perUsd={UNIT_CONFIG.scc.perUsd}
        />
        <BoxPlotChart rows={display} unitLabel={unit} />
      </section>
    </main>
  )
}

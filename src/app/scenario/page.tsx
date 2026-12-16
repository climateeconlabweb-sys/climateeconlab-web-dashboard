'use client'
import { useEffect, useRef, useState } from 'react'
import TopNav from '@/components/TopNav'
import BandChart from '@/components/BandChart'
import DownloadMenu from '@/components/DownloadMenu'
import { useDataset } from '@/lib/dataset'
import { SIDO, NATION } from '@/lib/parse'
import { NATION_COLOR, REGION_COLORS } from '@/lib/colors'
import type { Dataset } from '@/lib/types'

const REGIONS = [NATION, ...SIDO]
const SECTORS = [
  { key: 'population', label: '인구', unit: '백만 명', sub: '전국·시도 인구' },
  { key: 'grdp', label: '1인당 소득', unit: '천만 원/명', sub: '전국 1인당 GDP · 시도 1인당 GRDP' },
  { key: 'emission', label: '온실가스', unit: 'MtCO₂eq', sub: '이산화탄소·메탄 등 여러 온실가스 포함' },
] as const satisfies readonly { key: keyof Dataset; label: string; unit: string; sub: string }[]
type SectorKey = (typeof SECTORS)[number]['key']
// 한 그래프에 겹치는 지역 수 상한 — 이보다 많으면 색이 서로 구분되지 않는다 (전국 + 색 8개)
const MAX_REGIONS = REGION_COLORS.length + 1

/** 한국 확률론적 미래 전망 시나리오 — 부문별 그래프를 세로로, 각 그래프에 선택 지역을 겹쳐 그린다 */
export default function ScenarioPage() {
  const data = useDataset()
  const [regions, setRegions] = useState<string[]>([NATION, '서울'])
  const [sectors, setSectors] = useState<SectorKey[]>(['population', 'grdp', 'emission'])
  const pickerRef = useRef<HTMLDetailsElement>(null)
  // 바깥을 누르면 지역 선택 창을 닫는다
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) pickerRef.current.open = false
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  // 색은 지역에 붙는다: 전국은 먹색, 나머지는 선택 순서대로 고정 색
  const others = regions.filter((r) => r !== NATION)
  const colorOf = (r: string) => (r === NATION ? NATION_COLOR : REGION_COLORS[others.indexOf(r)])
  const toggleRegion = (r: string) =>
    setRegions((cur) => (cur.includes(r) ? cur.filter((x) => x !== r) : cur.length >= MAX_REGIONS ? cur : [...cur, r]))
  const toggleSector = (k: SectorKey) =>
    setSectors((cur) => (cur.includes(k) ? (cur.length > 1 ? cur.filter((x) => x !== k) : cur) : SECTORS.map((s) => s.key).filter((x) => x === k || cur.includes(x))))

  return (
    <main>
      <TopNav active="/scenario" />
      <header className="page-head">
        <h1>한국 확률론적 미래 전망 시나리오</h1>
        <p>전국·시도별 5년 단위 인구 · 1인당 소득 · 온실가스 확률론적 시나리오</p>
      </header>
      <div className="filter-bar">
        <div className="filter-group">
          <span className="group-label">지역</span>
          <details className="multi-select" ref={pickerRef}>
            <summary className="filter-btn selected">{regions.length ? `${regions.join(', ')} ▾` : '선택 ▾'}</summary>
            <div className="ms-panel" role="group" aria-label="지역 선택">
              {REGIONS.map((r) => {
                const on = regions.includes(r)
                const full = !on && regions.length >= MAX_REGIONS
                return (
                  <label key={r} className={full ? 'disabled' : undefined}>
                    <input type="checkbox" checked={on} disabled={full} onChange={() => toggleRegion(r)} />
                    {r}
                  </label>
                )
              })}
              <div style={{ gridColumn: '1 / -1', fontSize: 11.5, color: 'var(--ink-muted)', padding: '4px 4px 0' }}>최대 {MAX_REGIONS}개 지역</div>
            </div>
          </details>
        </div>
        <div className="filter-group" role="group" aria-label="부문">
          <span className="group-label">부문</span>
          {SECTORS.map((s) => (
            <button key={s.key} type="button" className={`filter-btn${sectors.includes(s.key) ? ' selected' : ''}`} aria-pressed={sectors.includes(s.key)} onClick={() => toggleSector(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {SECTORS.filter((s) => sectors.includes(s.key)).map((s) => {
        const rows = data[s.key].filter((r) => regions.includes(r.region))
        const years = data[s.key].map((r) => r.year)
        const svgId = `scenario-${s.key}`
        return (
          <section className="section chart-wrap" key={s.key}>
            <div className="section-head">
              <div>
                <h2>한국 확률론적 미래 전망 시나리오 — {s.label}</h2>
                <p className="section-note">{s.sub} · 단위 {s.unit}</p>
              </div>
              <DownloadMenu
                svgId={svgId} imageName={`시나리오_${s.label}`}
                excelRows={rows.map((r) => ({ 지역: r.region, 연도: r.year, mean: r.mean, p05: r.p05, p95: r.p95 }))}
                excelName={`시나리오_${s.label}.xlsx`}
              />
            </div>
            {regions.length === 0 ? (
              <div className="empty-state">지역을 선택해 주세요</div>
            ) : (
              <BandChart
                series={regions.map((r) => ({ key: r, label: r, color: colorOf(r), points: rows.filter((x) => x.region === r) }))}
                range={[Math.min(...years), Math.max(...years)]} unitLabel={s.unit} svgId={svgId}
                ariaLabel={`${s.label} 확률론적 시나리오`} valueTitle={`${s.label} (${s.unit})`} height={360}
              />
            )}
          </section>
        )
      })}
    </main>
  )
}

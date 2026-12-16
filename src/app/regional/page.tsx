'use client'
import { useState } from 'react'
import TopNav from '@/components/TopNav'
import SidoMap, { mapColor } from '@/components/SidoMap'
import BandChart from '@/components/BandChart'
import DownloadMenu from '@/components/DownloadMenu'
import { useDataset } from '@/lib/dataset'
import { MAP_RAMP } from '@/lib/colors'
import { fmtFull } from '@/lib/format'

const SECTORS = {
  cost: { label: '피해비용', unit: '조 원', title: '연 피해비용', key: 'cost' },
  deaths: { label: '사망자수', unit: '명', title: '연 사망자수', key: 'deaths' },
} as const
type Sector = keyof typeof SECTORS
// 지도로 보여주는 연도 (값은 5년마다 있지만 지도는 이 두 해만 — 연구소 요청)
const MAP_YEARS = [2035, 2050] as const

/** 한국 지역별 기후변화 피해 추정 — 시도 지도 + 선택 시도의 연도별 추이 */
export default function RegionalPage() {
  const data = useDataset()
  const [sector, setSector] = useState<Sector>('deaths')
  const [year, setYear] = useState<(typeof MAP_YEARS)[number]>(2035)
  const [selected, setSelected] = useState<string | null>(null)
  const s = SECTORS[sector]
  const valueLabel = `${s.title}(${s.unit})`

  const yearRows = data.regional.filter((r) => r.year === year)
  const values = new Map(yearRows.map((r) => [r.region, r[s.key]]))
  // 2035·2050 두 해가 같은 색 기준을 쓰도록 범례 범위를 두 해 값 전체로 고정
  const legendVals = data.regional.filter((r) => (MAP_YEARS as readonly number[]).includes(r.year)).map((r) => r[s.key]).filter((v): v is number => v !== null)
  const domain: [number, number] = legendVals.length ? [Math.min(...legendVals), Math.max(...legendVals)] : [0, 1]
  const color = mapColor(domain[0], domain[1])

  const detail = selected ? data.regional.filter((r) => r.region === selected).sort((a, b) => a.year - b.year) : []
  const years = data.regional.map((r) => r.year)
  const range: [number, number] = [Math.min(...years), Math.max(...years)]

  return (
    <main>
      <TopNav active="/regional" />
      <header className="page-head">
        <h1>한국 지역별 기후변화 피해 추정</h1>
        <p>한국 시도별 5년 단위 연 기후변화 피해비용 및 사망자 수 추정치</p>
      </header>
      <div className="filter-bar">
        <div className="filter-group" role="group" aria-label="부문">
          <span className="group-label">부문</span>
          {(Object.keys(SECTORS) as Sector[]).map((k) => (
            <button key={k} type="button" className={`filter-btn${sector === k ? ' selected' : ''}`} onClick={() => setSector(k)}>{SECTORS[k].label}</button>
          ))}
        </div>
        <div className="filter-group" role="group" aria-label="연도">
          <span className="group-label">연도</span>
          {MAP_YEARS.map((y) => (
            <button key={y} type="button" className={`filter-btn${year === y ? ' selected' : ''}`} onClick={() => setYear(y)}>{y}년</button>
          ))}
        </div>
      </div>

      <section className="section chart-wrap">
        <div className="section-head">
          <div>
            <h2>한국 시도별 기후변화 피해 — {year}년 {s.title}</h2>
            <p className="section-note">시도에 마우스를 올리면 값이, 클릭하면 연도별 추이가 나타납니다</p>
          </div>
          <DownloadMenu
            svgId="regional-map" imageName={`시도별_${s.title}_${year}`}
            excelRows={yearRows.map((r) => ({ 연도: r.year, 지역: r.region, [valueLabel]: r[s.key] }))}
            excelName={`시도별_${s.title}_${year}.xlsx`}
          />
        </div>
        <div className="section-body" style={{ gridTemplateColumns: 'minmax(0, 1fr) 360px' }}>
          <SidoMap
            values={values} domain={domain} selected={selected} onSelect={setSelected}
            tooltipTitle={(r) => `${year}년 ${r}`} valueLabel={valueLabel} svgId="regional-map"
          />
          <div className="side-panel">
            <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 10 }}>지역별 {valueLabel}</div>
              <div style={{ height: 12, borderRadius: 6, background: `linear-gradient(90deg, ${MAP_RAMP.join(', ')})` }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-secondary)', marginTop: 4 }}>
                <span>{fmtFull(domain[0])}</span>
                <span>{fmtFull(domain[1])}</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 6 }}>2035·2050년 공통 기준</div>
            </div>

            <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px' }}>
              {selected ? (
                <>
                  <div className="section-head" style={{ alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="swatch" style={{ background: values.get(selected) == null ? 'var(--surface)' : color(values.get(selected)!) }} />
                        {selected}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>5년 단위 {valueLabel} 추정</div>
                    </div>
                    <DownloadMenu
                      svgId="regional-detail" imageName={`${selected}_${s.title}`}
                      excelRows={detail.map((r) => ({ 연도: r.year, 지역: r.region, [valueLabel]: r[s.key] }))}
                      excelName={`${selected}_${s.title}.xlsx`}
                    />
                  </div>
                  <BandChart
                    series={[{ key: selected, label: selected, color: 'var(--map-6)', points: detail.map((r) => ({ year: r.year, mean: r[s.key] })) }]}
                    range={range} unitLabel={s.unit} svgId="regional-detail" ariaLabel={`${selected} 연도별 ${s.title}`}
                    meanLabel={valueLabel} width={440} height={320} legend={false}
                  />
                </>
              ) : (
                <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '24px 0', textAlign: 'center' }}>지도에서 시도를 클릭하면<br />연도별 추이가 여기에 나타납니다</div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

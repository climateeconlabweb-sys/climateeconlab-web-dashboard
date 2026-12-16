'use client'
import { useEffect, useMemo, useState } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import { scaleLinear } from 'd3-scale'
import { merge } from 'topojson-client'
import type { Topology, GeometryCollection, Polygon, MultiPolygon } from 'topojson-specification'
import { fmtFull } from '@/lib/format'
import { asset } from '@/lib/base-path'
import { MAP_RAMP } from '@/lib/colors'
import ChartTooltip, { type TooltipState } from './ChartTooltip'

const W = 640
const H = 720
// 지도 파일(시군구) 코드 앞 2자리 → 시트의 시도 이름
const SIDO_BY_PREFIX: Record<string, string> = {
  '11': '서울', '21': '부산', '22': '대구', '23': '인천', '24': '광주', '25': '대전', '26': '울산', '29': '세종',
  '31': '경기', '32': '강원', '33': '충북', '34': '충남', '35': '전북', '36': '전남', '37': '경북', '38': '경남', '39': '제주',
}
// 경기는 서울을 둘러싼 모양이라 중심점이 서울 라벨과 겹침 → 남동쪽으로, 세종은 충남과 붙음 → 위로
const LABEL_OFFSET: Record<string, [number, number]> = { '31': [26, 34], '29': [8, -14] }

type Geom = Polygon<{ code: string }> | MultiPolygon<{ code: string }>

/** 지도 색 — 램프 7색을 [lo, hi]에 고르게 펼친 연속 척도 */
export function mapColor(lo: number, hi: number) {
  const stops = MAP_RAMP.map((_, i) => lo + ((hi - lo) * i) / (MAP_RAMP.length - 1))
  return scaleLinear<string>().domain(stops).range(MAP_RAMP).clamp(true)
}

interface Props {
  values: Map<string, number | null>
  domain: [number, number]
  selected: string | null
  onSelect: (region: string | null) => void
  tooltipTitle: (region: string) => string
  valueLabel: string
  svgId: string
}

/** 한국 시도 단계구분도 — 시군구 경계를 시도별로 합쳐 17개 영역으로 그린다 */
export default function SidoMap({ values, domain, selected, onSelect, tooltipTitle, valueLabel, svgId }: Props) {
  const [topo, setTopo] = useState<Topology | null | undefined>(undefined)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  useEffect(() => {
    fetch(asset('/geo/sigungu.topo.json')).then((r) => r.json()).then(setTopo).catch(() => setTopo(null))
  }, [])

  const shapes = useMemo(() => {
    if (!topo) return []
    const geoms = (topo.objects[Object.keys(topo.objects)[0]] as GeometryCollection<{ code: string }>).geometries as Geom[]
    const merged = Object.keys(SIDO_BY_PREFIX).map((p) => ({
      p, name: SIDO_BY_PREFIX[p], geo: merge(topo, geoms.filter((g) => g.properties!.code.startsWith(p))),
    }))
    const path = geoPath(geoMercator().fitSize([W, H], { type: 'FeatureCollection', features: merged.map((m) => ({ type: 'Feature', properties: {}, geometry: m.geo })) }))
    return merged.map((m) => {
      const [cx, cy] = path.centroid(m.geo)
      const [ox, oy] = LABEL_OFFSET[m.p] ?? [0, 0]
      return { ...m, d: path(m.geo) ?? '', lx: cx + ox, ly: cy + oy }
    })
  }, [topo])

  if (topo === undefined) return <div className="empty-state">지도를 불러오는 중…</div>
  if (!topo) return <div className="empty-state">지도 데이터를 불러오지 못했습니다</div>

  const color = mapColor(domain[0], domain[1])

  return (
    <div>
      <svg id={svgId} className="chart-svg" viewBox={`0 0 ${W} ${H}`} style={{ maxHeight: 620 }} role="img" aria-label="한국 시도별 기후변화 피해 지도" onMouseLeave={() => { setHovered(null); setTooltip(null) }}>
        <defs>
          <pattern id="hatch-nodata" width={6} height={6} patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <rect width={6} height={6} fill="var(--surface)" />
            <line x1={0} y1={0} x2={0} y2={6} stroke="var(--ink-muted)" strokeWidth={1.2} />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="var(--bg)" onClick={() => onSelect(null)} />
        {shapes.map((s) => {
          const v = values.get(s.name)
          return (
            <path
              key={s.p} d={s.d}
              fill={v == null ? 'url(#hatch-nodata)' : color(v)}
              stroke="var(--bg)" strokeWidth={0.8}
              style={{ cursor: 'pointer' }}
              role="button" aria-label={s.name}
              onClick={() => onSelect(selected === s.name ? null : s.name)}
              onMouseEnter={() => setHovered(s.name)}
              onMouseMove={(e) => setTooltip({
                x: e.clientX, y: e.clientY, title: tooltipTitle(s.name),
                ...(v == null ? { note: '데이터 없음' } : { rows: [[valueLabel, fmtFull(v)]] }),
              })}
            />
          )
        })}
        {/* 호버·선택 강조 — 위에 한 번 더 그려 테두리가 이웃에 가리지 않게 */}
        {shapes.filter((s) => s.name === hovered || s.name === selected).map((s) => (
          <path key={`hl-${s.p}`} d={s.d} fill="none" stroke="var(--ink)" strokeWidth={s.name === selected ? 2 : 1.2} pointerEvents="none" />
        ))}
        {shapes.map((s) => (
          <text
            key={`t-${s.p}`} x={s.lx} y={s.ly} textAnchor="middle" dy="0.35em"
            fontSize={11} fontWeight={600} fill="var(--ink)" stroke="var(--bg)" strokeWidth={2.5} paintOrder="stroke" pointerEvents="none"
          >
            {s.name}
          </text>
        ))}
      </svg>
      <ChartTooltip tooltip={tooltip} />
    </div>
  )
}

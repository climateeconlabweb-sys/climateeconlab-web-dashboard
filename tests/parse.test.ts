import { describe, it, expect } from 'vitest'
import * as XLSX from 'xlsx'
import { normalizeSccRows, normalizeDamageRows, normalizeRegionalRows, normalizeScenarioRows, validateDataset, datasetFromTabs } from '@/lib/parse'
import { tabsOf } from '@/lib/sheets'
import type { Dataset } from '@/lib/types'

// 실제 시트 구조(Web_Page_Data_261208): 1열 공백, 위에 제목 줄, 그 아래 헤더
const sccSheet = [
  [null, '2025년 SCC (단위: 천원/tCO2eq)'],
  [null, 'country', 'model', 'ECS', 'DR', 'mean', 'p05', 'p25', 'p50', 'p75', 'p95'],
  [null, 'kor', 'RICE', 2.6, 2, 2.8, 1.5, 2.1, 2.7, 3.3, 4.3],
  [null, 'global', 'FUND', 2.6, 2, 136.0, -49.6, 18.7, 86.7, 198.7, 505.7],
]
const damageSheet = [
  [null, '기후변화 피해비용 (단위: 조원)'],
  [null, 'country', 'model', 'year', 'ecs', 'dr', 'mean', 'p05', 'p95'],
  [null, 'kor', 'RICE', 2025, 2.6, 2, 3.9, 2.6, 5.5],
]

describe('normalizeSccRows', () => {
  it('헤더를 찾아 country별 SccRow로 나눈다', () => {
    const { kor, global } = normalizeSccRows(sccSheet)
    expect(kor).toEqual([{ model: 'RICE', ecs: 2.6, dr: 2, mean: 2.8, p05: 1.5, p25: 2.1, p50: 2.7, p75: 3.3, p95: 4.3 }])
    expect(global[0].model).toBe('FUND')
  })
  it('알 수 없는 모형이면 예외를 던진다', () => {
    const bad = [...sccSheet.slice(0, 2), [null, 'kor', 'XXX', 2.6, 2, 1, 1, 1, 1, 1, 1]]
    expect(() => normalizeSccRows(bad)).toThrow(/XXX/)
  })
  it('숫자 칸이 모두 빈 행(결과 미완성 모형)은 건너뛰고, 일부만 빈 행은 예외', () => {
    // 엑셀 내보내기는 빈 칸이 null, Apps Script는 '' — 둘 다 빈 칸
    const pending = [...sccSheet, [null, 'kor', '앙상블', 2.6, 2, '', '', '', '', '', ''], [null, 'kor', 'WITCH', 2.6, 2, null, null, null, null, null, null]]
    expect(normalizeSccRows(pending).kor.map((r) => r.model)).toEqual(['RICE'])
    const partial = [...sccSheet, [null, 'kor', 'WITCH', 2.6, 2, 1, null, 1, 1, 1, 1]]
    expect(() => normalizeSccRows(partial)).toThrow(/p05/)
  })
})

describe('normalizeDamageRows', () => {
  it('year·mean·p05·p95만으로 변환', () => {
    const { kor } = normalizeDamageRows(damageSheet)
    expect(kor[0]).toEqual({ model: 'RICE', year: 2025, ecs: 2.6, dr: 2, mean: 3.9, p05: 2.6, p95: 5.5 })
  })
})

describe('normalizeRegionalRows', () => {
  const regSheet = [
    [null, 'year', 'region', '사망자수(명)', '피해비용(조원)'],
    [null, 2030, '강원', 221, 0.03],
    [null, 2035, '강원', null, ''],   // 빈 칸은 null 유지(지도에서 "데이터 없음")
  ]
  it('사망자수·피해비용 컬럼을 이름으로 찾는다', () => {
    const rows = normalizeRegionalRows(regSheet)
    expect(rows[0]).toEqual({ region: '강원', year: 2030, deaths: 221, cost: 0.03 })
    expect(rows[1]).toEqual({ region: '강원', year: 2035, deaths: null, cost: null })
  })
  it('모르는 지역 이름이면 예외', () => {
    expect(() => normalizeRegionalRows([...regSheet, [null, 2030, '강원도', 1, 1]])).toThrow(/강원도/)
  })
})

describe('normalizeScenarioRows', () => {
  it('전국 포함, 빈 행은 건너뜀', () => {
    const rows = normalizeScenarioRows([
      [null, '인구 (백만명)'],
      [null, 'region', 'year', 'mean', 'p05', 'p95'],
      [null, '전국', 2025, 51.6, 51.2, 52],
      [null, '서울', 2025, null, null, null],
    ])
    expect(rows).toEqual([{ region: '전국', year: 2025, mean: 51.6, p05: 51.2, p95: 52 }])
  })
})

describe('validateDataset', () => {
  const empty: Dataset = { globalScc: [], korScc: [], globalDamage: [], korDamage: [], regional: [], population: [], grdp: [], emission: [] }
  it('행 수가 모자라면 오류 목록을 돌려준다', () => {
    expect(validateDataset(empty).join('\n')).toMatch(/SCC\(global\)/)
  })
})

describe('datasetFromTabs — 실제 시트 사본(data-source/Web_Page_Data_261208.xlsx)', () => {
  const tabs = tabsOf(XLSX.readFile('data-source/Web_Page_Data_261208.xlsx'))
  it('6개 탭을 읽고, 결과가 없는 WITCH·앙상블은 빠진다', () => {
    const d = datasetFromTabs(tabs)
    expect(new Set(d.korScc.map((r) => r.model))).toEqual(new Set(['RICE', 'FUND', 'PAGE']))
    expect(d.korDamage).toHaveLength(3 * 9 * 16)
    expect(new Set(d.regional.map((r) => r.region)).size).toBe(17)
    expect(d.population.some((r) => r.region === '전국')).toBe(true)
  })
  it('모형 하나를 일부만 채우면 검증에서 막는다', () => {
    const scc = tabs['SCC'].map((r) => [...r])
    const meanCol = scc.find((r) => r.includes('mean'))!.indexOf('mean')
    const i = scc.findIndex((r) => r.includes('WITCH'))
    scc[i] = scc[i].map((c, j) => (j >= meanCol ? 1 : c))  // WITCH 9조합 중 1행만 채움
    expect(() => datasetFromTabs({ ...tabs, SCC: scc })).toThrow(/WITCH 행 수/)
  })
})

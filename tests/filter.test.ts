import { describe, it, expect } from 'vitest'
import { DEFAULT_FILTER, comboCount, matchRows } from '@/lib/filter'
import { availableModels } from '@/lib/dataset'

const rows = [
  { model: 'FUND', ecs: 2.6, dr: 2 }, { model: 'FUND', ecs: 3.3, dr: 2 },
  { model: 'RICE', ecs: 2.6, dr: 2.5 }, { model: 'PAGE', ecs: 4.1, dr: 3 },
] as const
const ALL = { ...DEFAULT_FILTER, model: 'ALL', ecs: 'ALL', dr: 'ALL' } as const

describe('filter', () => {
  it('시작 페이지 기본값: 한국 · RICE · 2.6℃ · 2% · 원 (연구소 요청)', () => {
    expect(DEFAULT_FILTER).toEqual({ region: 'KOR', model: 'RICE', ecs: 2.6, dr: 2, currency: 'KRW' })
  })
  it('조합 수: 전체×전체×전체=모형 수×9, 개별×전체×전체=9, 개별×개별×개별=1', () => {
    expect(comboCount(ALL, 3)).toBe(27)
    expect(comboCount({ ...ALL, model: 'FUND' }, 3)).toBe(9)
    expect(comboCount(DEFAULT_FILTER, 3)).toBe(1)
  })
  it('matchRows: ALL은 통과, 개별 값은 일치만', () => {
    expect(matchRows(rows as never, ALL)).toHaveLength(4)
    expect(matchRows(rows as never, { ...ALL, model: 'FUND' })).toHaveLength(2)
    expect(matchRows(rows as never, { ...ALL, model: 'FUND', ecs: 3.3 })).toHaveLength(1)
  })
  it('availableModels: 값이 있는 모형만, 정해진 순서(RICE·FUND·PAGE·WITCH·앙상블)로', () => {
    expect(availableModels(rows as never)).toEqual(['RICE', 'FUND', 'PAGE'])
    expect(availableModels([], [{ model: '앙상블' }])).toEqual(['앙상블'])
  })
})

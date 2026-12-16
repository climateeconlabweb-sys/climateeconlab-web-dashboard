import type { Model, Ecs, Dr } from './types'

export interface FilterState {
  region: 'Global' | 'KOR'
  model: 'ALL' | Model
  ecs: 'ALL' | Ecs
  dr: 'ALL' | Dr
  currency: 'KRW' | 'USD'
}
/** 피해비용 페이지(시작 페이지) 기본 선택 — 연구소 요청 2026-12-08 */
export const DEFAULT_FILTER: FilterState = { region: 'KOR', model: 'RICE', ecs: 2.6, dr: 2, currency: 'KRW' }

export function comboCount(f: FilterState, modelCount: number): number {
  return (f.model === 'ALL' ? modelCount : 1) * (f.ecs === 'ALL' ? 3 : 1) * (f.dr === 'ALL' ? 3 : 1)
}

export function matchRows<T extends { model: Model; ecs: Ecs; dr: Dr }>(rows: readonly T[], f: FilterState): T[] {
  return rows.filter((r) =>
    (f.model === 'ALL' || r.model === f.model) &&
    (f.ecs === 'ALL' || r.ecs === f.ecs) &&
    (f.dr === 'ALL' || r.dr === f.dr))
}

/** 선택 조건을 한 줄로: "통합평가모형(IAM) RICE · ECS 2.6℃ · 할인율 2%" */
export function conditionText(f: FilterState): string {
  return [
    `통합평가모형(IAM) ${f.model === 'ALL' ? '전체' : f.model}`,
    `ECS ${f.ecs === 'ALL' ? '전체' : `${f.ecs}℃`}`,
    `할인율 ${f.dr === 'ALL' ? '전체' : `${f.dr}%`}`,
  ].join(' · ')
}

// 모형 순서는 화면 전체에서 이 순서를 따른다 (연구소 요청 2026-12-08)
export const MODELS = ['RICE', 'FUND', 'PAGE', 'WITCH', '앙상블'] as const
export type Model = (typeof MODELS)[number]
export const ECS_VALUES = [2.6, 3.3, 4.1] as const
export const DR_VALUES = [2, 2.5, 3] as const
export type Ecs = (typeof ECS_VALUES)[number]
export type Dr = (typeof DR_VALUES)[number]
export const YEARS = Array.from({ length: 16 }, (_, i) => 2025 + i * 5)

/** 연도별 평균과 5~95 백분위 구간 — 피해비용·시나리오 그래프 공통 */
export interface Band { mean: number; p05: number; p95: number }
export interface Combo { model: Model; ecs: Ecs; dr: Dr }

export interface SccRow extends Combo, Band { p25: number; p50: number; p75: number }
export interface DamageRow extends Combo, Band { year: number }
/** 시도별 연 피해 — 빈 칸은 null (지도에서 "데이터 없음") */
export interface RegionalRow { region: string; year: number; deaths: number | null; cost: number | null }
export interface ScenarioRow extends Band { region: string; year: number }

export interface Dataset {
  globalScc: SccRow[]
  korScc: SccRow[]
  globalDamage: DamageRow[]
  korDamage: DamageRow[]
  regional: RegionalRow[]
  population: ScenarioRow[]
  grdp: ScenarioRow[]
  emission: ScenarioRow[]
}

export interface FxInfo { rate: number; asOf: string | null; isFallback: boolean }

/** 빌드 시점에 구글 시트에서 만들어 두는 데이터 파일 (src/data/dataset.json) */
export interface Snapshot extends Dataset {
  /** 이 데이터를 시트에서 읽어온 시각 (ISO). 화면에는 띄우지 않고 점검용으로만 둔다 */
  generatedAt: string
  fx: FxInfo
}

import { MODELS, ECS_VALUES, DR_VALUES, YEARS, type SccRow, type DamageRow, type RegionalRow, type ScenarioRow, type Dataset, type Model, type Ecs, type Dr } from './types'

/** 구글 시트 탭 이름 — 시트에서 탭 이름을 바꾸면 여기도 같이 바꿔야 한다 */
export const TABS = {
  damage: 'Damage',
  scc: 'SCC',
  regional: '지역별 기후변화 피해',
  population: '인구시나리오',
  grdp: '1인당GRDP',
  emission: '배출시나리오',
} as const

/** 시트의 시도 이름(짧은 표기) — 지도·시나리오 지역 선택지의 순서이기도 하다 */
export const SIDO = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'] as const
export const NATION = '전국'

type Sheet = unknown[][]

function findHeader(sheet: Sheet, key: string): { headerIdx: number; cols: Record<string, number> } {
  for (let i = 0; i < sheet.length; i++) {
    const row = sheet[i] ?? []
    const j = row.findIndex((c) => typeof c === 'string' && c.trim().toLowerCase() === key)
    if (j >= 0) {
      const cols: Record<string, number> = {}
      row.forEach((c, idx) => { if (typeof c === 'string' && c.trim()) cols[c.trim().toLowerCase()] = idx })
      return { headerIdx: i, cols }
    }
  }
  throw new Error(`헤더(${key})를 찾을 수 없습니다`)
}
// 엑셀 내보내기는 빈 칸을 null, Apps Script는 ''로 준다
const isBlank = (v: unknown) => v == null || v === ''
function asModel(v: unknown): Model {
  if (typeof v === 'string' && (MODELS as readonly string[]).includes(v.trim())) return v.trim() as Model
  throw new Error(`알 수 없는 모형: ${String(v)}`)
}
function asNum(v: unknown, label: string): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  throw new Error(`숫자가 아닌 값(${label}): ${String(v)}`)
}
function asEcs(v: unknown): Ecs {
  const n = asNum(v, 'ECS')
  if ((ECS_VALUES as readonly number[]).includes(n)) return n as Ecs
  throw new Error(`알 수 없는 ECS: ${n}`)
}
function asDr(v: unknown): Dr {
  const n = asNum(v, 'DR')
  if ((DR_VALUES as readonly number[]).includes(n)) return n as Dr
  throw new Error(`알 수 없는 DR: ${n}`)
}
function asCountry(v: unknown): 'kor' | 'global' {
  const s = String(v ?? '').trim().toLowerCase()
  if (s === 'kor' || s === 'global') return s
  throw new Error(`알 수 없는 country: ${String(v)}`)
}
function asRegion(v: unknown, allowNation: boolean): string {
  const s = String(v ?? '').trim()
  if ((SIDO as readonly string[]).includes(s) || (allowNation && s === NATION)) return s
  throw new Error(`알 수 없는 지역: ${s}`)
}

/**
 * 숫자 칸들을 읽는다. 결과가 아직 안 나온 행은 숫자 칸을 모두 비워 둔다 → null(건너뜀).
 * 일부만 빈 행은 오타로 보고 에러.
 */
function readStats<K extends string>(row: unknown[], cols: Record<string, number>, keys: readonly K[]): Record<K, number> | null {
  if (keys.every((k) => isBlank(row[cols[k]]))) return null
  return Object.fromEntries(keys.map((k) => [k, asNum(row[cols[k]], k)])) as Record<K, number>
}

const SCC_KEYS = ['mean', 'p05', 'p25', 'p50', 'p75', 'p95'] as const
const BAND_KEYS = ['mean', 'p05', 'p95'] as const

/** SCC 탭: country · model · ECS · DR · mean · p05 · p25 · p50 · p75 · p95 */
export function normalizeSccRows(sheet: Sheet): { kor: SccRow[]; global: SccRow[] } {
  const { headerIdx, cols } = findHeader(sheet, 'model')
  const out = { kor: [] as SccRow[], global: [] as SccRow[] }
  for (const row of sheet.slice(headerIdx + 1)) {
    if (!row || isBlank(row[cols['model']])) continue
    const stats = readStats(row, cols, SCC_KEYS)
    if (!stats) continue
    out[asCountry(row[cols['country']])].push({ model: asModel(row[cols['model']]), ecs: asEcs(row[cols['ecs']]), dr: asDr(row[cols['dr']]), ...stats })
  }
  return out
}

/** Damage 탭: country · model · year · ecs · dr · mean · p05 · p95 */
export function normalizeDamageRows(sheet: Sheet): { kor: DamageRow[]; global: DamageRow[] } {
  const { headerIdx, cols } = findHeader(sheet, 'model')
  const out = { kor: [] as DamageRow[], global: [] as DamageRow[] }
  for (const row of sheet.slice(headerIdx + 1)) {
    if (!row || isBlank(row[cols['model']])) continue
    const stats = readStats(row, cols, BAND_KEYS)
    if (!stats) continue
    out[asCountry(row[cols['country']])].push({
      model: asModel(row[cols['model']]), year: asNum(row[cols['year']], 'year'),
      ecs: asEcs(row[cols['ecs']]), dr: asDr(row[cols['dr']]), ...stats,
    })
  }
  return out
}

/** 지역별 기후변화 피해 탭: year · region · 사망자수(명) · 피해비용(조원). 빈 칸은 null */
export function normalizeRegionalRows(sheet: Sheet): RegionalRow[] {
  const { headerIdx, cols } = findHeader(sheet, 'region')
  const colOf = (re: RegExp) => {
    const name = Object.keys(cols).find((k) => re.test(k))
    if (name === undefined) throw new Error(`지역별 탭: ${re} 컬럼을 찾을 수 없습니다`)
    return cols[name]
  }
  const ci = colOf(/^피해/), di = colOf(/^사망/)
  const opt = (v: unknown, label: string) => (isBlank(v) ? null : asNum(v, label))
  return sheet.slice(headerIdx + 1)
    .filter((r) => r && !isBlank(r[cols['region']]))
    .map((r) => ({
      region: asRegion(r[cols['region']], false),
      year: asNum(r[cols['year']], 'year'),
      deaths: opt(r[di], '사망자수'),
      cost: opt(r[ci], '피해비용'),
    }))
}

/** 시나리오 탭(인구·1인당GRDP·배출): region · year · mean · p05 · p95 */
export function normalizeScenarioRows(sheet: Sheet): ScenarioRow[] {
  const { headerIdx, cols } = findHeader(sheet, 'region')
  const out: ScenarioRow[] = []
  for (const row of sheet.slice(headerIdx + 1)) {
    if (!row || isBlank(row[cols['region']])) continue
    const stats = readStats(row, cols, BAND_KEYS)
    if (!stats) continue
    out.push({ region: asRegion(row[cols['region']], true), year: asNum(row[cols['year']], 'year'), ...stats })
  }
  return out
}

/** 탭 이름 → 2차원 배열(엑셀 내보내기든 Apps Script든)로 데이터셋을 조립한다. 형식이 깨졌으면 예외 */
export function datasetFromTabs(tabs: Record<string, Sheet | null | undefined>): Dataset {
  const tab = (name: string): Sheet => {
    const t = tabs[name]
    if (!t) throw new Error(`시트 탭 없음: ${name}`)
    return t
  }
  // 탭별로 어디서 깨졌는지 알려준다
  const read = <T,>(name: string, fn: (s: Sheet) => T): T => {
    try { return fn(tab(name)) } catch (e) { throw new Error(`[${name}] ${e instanceof Error ? e.message : e}`) }
  }
  const scc = read(TABS.scc, normalizeSccRows)
  const damage = read(TABS.damage, normalizeDamageRows)
  const dataset: Dataset = {
    globalScc: scc.global,
    korScc: scc.kor,
    globalDamage: damage.global,
    korDamage: damage.kor,
    regional: read(TABS.regional, normalizeRegionalRows),
    population: read(TABS.population, normalizeScenarioRows),
    grdp: read(TABS.grdp, normalizeScenarioRows),
    emission: read(TABS.emission, normalizeScenarioRows),
  }
  const errors = validateDataset(dataset)
  if (errors.length) throw new Error(`시트 데이터 검증 실패:\n${errors.join('\n')}`)
  return dataset
}

/** 시트 수정으로 데이터가 깨졌는지 확인 — 문제 없으면 빈 배열 */
export function validateDataset(d: Dataset): string[] {
  const errors: string[] = []
  const check = (cond: boolean, msg: string) => { if (!cond) errors.push(msg) }
  // 모형 단위로 "전부 채움 또는 전부 비움"만 허용 — 결과가 나온 모형부터 사이트에 나타난다
  const combos = ECS_VALUES.length * DR_VALUES.length
  for (const [name, rows, per] of [['SCC(global)', d.globalScc, 1], ['SCC(kor)', d.korScc, 1], ['Damage(global)', d.globalDamage, YEARS.length], ['Damage(kor)', d.korDamage, YEARS.length]] as const) {
    check(rows.length > 0, `${name}: 값이 채워진 모형이 하나도 없음`)
    for (const m of MODELS) {
      const n = rows.filter((r) => r.model === m).length
      check(n === 0 || n === combos * per, `${name}: ${m} 행 수가 ${combos * per}이 아님 (${n}) — 모형의 칸은 전부 채우거나 전부 비워 주세요`)
    }
  }
  check(d.regional.length > 0, '지역별 기후변화 피해: 행이 없음')
  for (const [name, rows] of [['인구시나리오', d.population], ['1인당GRDP', d.grdp], ['배출시나리오', d.emission]] as const) {
    check(rows.length > 0, `${name}: 값이 채워진 행이 없음`)
  }
  return errors
}

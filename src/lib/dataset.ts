'use client'
import { useEffect, useState } from 'react'
import { MODELS, type Model, type Dataset, type Snapshot } from './types'
import { datasetFromTabs } from './parse'
import snapshot from '@/data/dataset.json'

/** 빌드 시점에 구워 둔 스냅샷 — 실시간 데이터를 못 받았을 때의 대비책 (npm run convert) */
export const DATA = snapshot as unknown as Snapshot

/** 연구소 계정 Apps Script 웹 앱 주소 (scripts/sheet-live-data.gs). 시트 값을 그대로 돌려준다. 공개 주소라 비밀값 아님 */
export const LIVE_DATA_URL = process.env.NEXT_PUBLIC_LIVE_DATA_URL
  ?? 'https://script.google.com/macros/s/AKfycbwuOpJuucklDWQQ1dQrpH3RSpmKXkk-qA0FfgRHGOuQxVhSdzLHsVbV8tLU-PfDuw-KiA/exec'

let live: Promise<Dataset | null> | null = null

/** 시트 최신값을 한 번만 받아 온다 (페이지 이동 간 공유). 실패·검증 오류면 null → 스냅샷 유지 */
function loadLive(): Promise<Dataset | null> {
  if (!LIVE_DATA_URL) return Promise.resolve(null)
  live ??= fetch(LIVE_DATA_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    .then((j: { tabs: Record<string, unknown[][]> }) => datasetFromTabs(j.tabs))
    .catch((e) => {
      console.warn('[실시간 데이터] 시트를 읽지 못해 저장본을 표시합니다:', e instanceof Error ? e.message : e)
      return null
    })
  return live
}

/** 화면용 데이터 — 처음엔 스냅샷, 시트 최신값이 도착하면 교체 */
export function useDataset(): Snapshot {
  const [data, setData] = useState<Snapshot>(DATA)
  useEffect(() => {
    let alive = true
    loadLive().then((d) => { if (alive && d) setData({ ...DATA, ...d }) })
    return () => { alive = false }
  }, [])
  return data
}

/** 숫자가 채워진 모형만 — 빈 모형은 필터 선택지·차트에서 숨긴다 */
export function availableModels(...rowSets: readonly { model: Model }[][]): Model[] {
  return MODELS.filter((m) => rowSets.some((rows) => rows.some((r) => r.model === m)))
}

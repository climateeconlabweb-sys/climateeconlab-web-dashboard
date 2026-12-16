import * as XLSX from 'xlsx'
import { datasetFromTabs } from './parse'
import { readServiceAccount, getAccessToken } from './google-auth'
import type { Dataset } from './types'

// 구글 시트 ID (Web_Page_Data_261208) — 시트를 갈아끼울 때는 환경변수로 덮어쓰면 코드 수정 없이 바뀜
const SHEET_ID = process.env.SHEET_ID ?? '1Y0XyPIop8OlyiZjPx9YPYGw_WXrdE5YWpHQeWOk0Efg'

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'

/**
 * 시트를 엑셀로 내려받는다.
 * 서비스 계정 키가 설정돼 있으면 Drive API로 인증해 읽고(시트 비공개 유지),
 * 없으면 공개 링크 방식으로 읽는다.
 */
async function loadWorkbook(id: string): Promise<XLSX.WorkBook> {
  const sa = readServiceAccount()
  const url = sa
    ? `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=${encodeURIComponent(XLSX_MIME)}`
    : `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`
  const headers = sa ? { Authorization: `Bearer ${await getAccessToken(sa, DRIVE_SCOPE)}` } : undefined

  const res = await fetch(url, { headers })
  if (!res.ok) {
    const hint = res.status !== 401 && res.status !== 403 && res.status !== 404
      ? ''
      : sa
        ? ` — 시트를 서비스 계정(${sa.clientEmail})에 "뷰어"로 공유했는지 확인해주세요`
        : ' — 시트 공유 설정을 "링크가 있는 모든 사용자: 뷰어"로 바꾸거나, GOOGLE_SERVICE_ACCOUNT_KEY를 설정해주세요'
    throw new Error(`시트(${id}) 불러오기 실패: HTTP ${res.status}${hint}`)
  }
  return XLSX.read(await res.arrayBuffer(), { type: 'array' })
}

/** 워크북의 탭들을 2차원 배열로 */
export function tabsOf(wb: XLSX.WorkBook): Record<string, unknown[][]> {
  return Object.fromEntries(
    wb.SheetNames.map((n) => [n, XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null }) as unknown[][]]),
  )
}

/** 구글 시트를 읽어 대시보드용 데이터셋으로. 형식이 깨졌으면 예외 */
export async function fetchDataset(): Promise<Dataset> {
  return datasetFromTabs(tabsOf(await loadWorkbook(SHEET_ID)))
}

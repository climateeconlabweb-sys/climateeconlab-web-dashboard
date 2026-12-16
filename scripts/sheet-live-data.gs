/**
 * 연구소 계정(climateeconlabweb@gmail.com)의 Apps Script 프로젝트 "사이트 데이터 API"에 들어 있는 코드.
 * 웹 앱으로 배포돼 있어, 사이트가 열릴 때마다 이 주소에서 시트 값을 바로 읽어 간다 (GitHub 배포·토큰 불필요).
 * 배포 설정: 웹 앱, 실행 계정 "나", 액세스 "모든 사용자".
 * 코드를 고친 뒤에는 배포 → 배포 관리 → 수정(연필) → 버전 "새 버전" → 배포 (주소가 유지된다).
 */
const SHEET_ID = '1Y0XyPIop8OlyiZjPx9YPYGw_WXrdE5YWpHQeWOk0Efg'
const TABS = ['Damage', 'SCC', '지역별 기후변화 피해', '인구시나리오', '1인당GRDP', '배출시나리오']
// shortcut: 시트 수정 후 최대 이 시간만큼 이전 값이 나간다. 즉시 반영이 필요하면 설치형 onEdit 트리거로 캐시를 비운다
const CACHE_SECONDS = 30

function doGet() {
  const cache = CacheService.getScriptCache()
  const cached = cache.getAll(TABS)
  const tabs = {}
  const fresh = {}
  let ss = null
  TABS.forEach((name) => {
    if (cached[name]) { tabs[name] = JSON.parse(cached[name]); return }
    ss = ss || SpreadsheetApp.openById(SHEET_ID)
    const sheet = ss.getSheetByName(name)
    tabs[name] = sheet ? sheet.getDataRange().getValues() : null
    const s = JSON.stringify(tabs[name])
    if (s.length < 95000) fresh[name] = s  // 캐시 한 칸 한도 100KB
  })
  if (Object.keys(fresh).length) cache.putAll(fresh, CACHE_SECONDS)
  return ContentService.createTextOutput(JSON.stringify({ tabs })).setMimeType(ContentService.MimeType.JSON)
}

// 구글 시트(Sample_National and Global)의 Apps Script에 붙여 넣는 코드.
// 시트 상단에 [사이트 반영] → [지금 배포] 메뉴를 만들고, 누르면 GitHub Actions 배포를 실행한다.
// 토큰: 이 저장소 하나에 Actions 읽기·쓰기 권한만 준 fine-grained 토큰을
//       프로젝트 설정 → 스크립트 속성 GITHUB_TOKEN 에 넣는다 (코드에 직접 쓰지 않는다).
const REPO = 'climateeconlabweb-sys/climateeconlab-web-dashboard'

function onOpen() {
  SpreadsheetApp.getUi().createMenu('사이트 반영').addItem('지금 배포', 'deploySite').addToUi()
}

function deploySite() {
  const ui = SpreadsheetApp.getUi()
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN')
  if (!token) return ui.alert('스크립트 속성 GITHUB_TOKEN 이 없습니다. 관리자에게 문의해 주세요.')
  const res = UrlFetchApp.fetch(`https://api.github.com/repos/${REPO}/actions/workflows/deploy.yml/dispatches`, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main' }),
    muteHttpExceptions: true,
  })
  if (res.getResponseCode() === 204) {
    ui.alert('배포를 시작했습니다. 2~3분 뒤 사이트에 반영됩니다.\n(숫자 칸이 일부만 비어 있으면 배포가 멈추고 사이트는 이전 값을 유지합니다.)')
  } else {
    ui.alert(`배포 요청 실패 (HTTP ${res.getResponseCode()}). 관리자에게 문의해 주세요.`)
  }
}

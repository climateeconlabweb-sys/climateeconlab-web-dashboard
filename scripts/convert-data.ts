import * as XLSX from 'xlsx'
import { writeFileSync, mkdirSync } from 'fs'
import { datasetFromTabs } from '../src/lib/parse'
import { fetchDataset, tabsOf } from '../src/lib/sheets'
import { fetchFx } from '../src/lib/fx'

// 사이트는 열릴 때마다 Apps Script로 시트를 바로 읽으므로 이 스크립트는 "스냅샷 갱신"용이다.
// 스냅샷 = 시트를 못 읽을 때 대신 보여줄 최근 저장본 (src/data/dataset.json).
//   npm run convert          구글 시트에서 받아 스냅샷 갱신
//   npm run convert -- xlsx  data-source/ 의 엑셀 파일에서 갱신
const LOCAL_XLSX = 'data-source/Web_Page_Data_261208.xlsx'

async function main() {
  const useLocal = process.argv.includes('xlsx')
  // 두 경로 모두 datasetFromTabs가 검증까지 수행한다
  const dataset = useLocal ? datasetFromTabs(tabsOf(XLSX.readFile(LOCAL_XLSX))) : await fetchDataset()

  const fx = await fetchFx()
  const snapshot = { ...dataset, generatedAt: new Date().toISOString(), fx }

  mkdirSync('src/data', { recursive: true })
  writeFileSync('src/data/dataset.json', JSON.stringify(snapshot))
  console.log(
    `데이터 갱신 완료 (${useLocal ? '로컬 엑셀' : '구글 시트'}): ` +
    `SCC ${dataset.globalScc.length}+${dataset.korScc.length}, ` +
    `Damage ${dataset.globalDamage.length}+${dataset.korDamage.length}, 지역별 ${dataset.regional.length}, ` +
    `시나리오 ${dataset.population.length}/${dataset.grdp.length}/${dataset.emission.length}\n` +
    `환율 ${fx.rate}원/USD${fx.isFallback ? ' (조회 실패, 고정값)' : ` (${fx.asOf})`}`,
  )
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1) })

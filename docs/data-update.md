# 데이터 수정·교체 절차

## 평소: 시트 숫자 고치기

구글 시트 `Web_Page_Data_261208`의 숫자를 고치면 **1분 안에 사이트에 반영**된다(페이지 새로고침 기준).
버튼·배포 작업은 필요 없다. 사이트가 열릴 때마다 연구소 계정의 Apps Script 웹 앱
("사이트 데이터 API", `scripts/sheet-live-data.gs`)에서 시트 값을 바로 읽어 오기 때문이다.

| 탭 | 사이트 페이지 |
|---|---|
| Damage | 기후변화 피해비용 |
| SCC | 탄소의 사회적 비용 |
| 지역별 기후변화 피해 | 한국 지역별 기후변화 피해 추정 |
| 인구시나리오 · 1인당GRDP · 배출시나리오 | 한국 확률론적 미래 전망 시나리오 |

- 결과가 아직 안 나온 모형(예: WITCH·앙상블)은 숫자 칸(mean~p95)을 **모두 비워 두면** 선택지와 그래프에서 숨겨진다.
  한 모형의 칸을 **전부** 채우면(SCC 9행, Damage 144행) 나타난다.
- 한 모형의 칸을 일부만 채우면 오타로 보고 새 값을 쓰지 않는다 — 사이트는 마지막 저장본을 그대로 보여준다.
  브라우저 개발자 도구 콘솔에 `[실시간 데이터]` 로 시작하는 이유가 찍힌다.
- 지역별 탭의 빈 칸은 지도에서 "데이터 없음"(빗금)으로 나온다.
- **탭 이름·헤더 이름(country, model, year, ecs, dr, mean, p05, … / region, 사망자수, 피해비용)은 바꾸지 않는다.**
  행 위치·제목 줄·빈 열은 바뀌어도 된다(헤더 이름으로 찾는다).

## 저장본 (대비책)

`src/data/dataset.json`은 웹 앱을 못 읽을 때 보여줄 저장본이다.
GitHub Actions가 6시간마다(`main` 푸시 때도) 시트를 서비스 계정으로 읽어 다시 만든다.

```bash
npm run convert          # 구글 시트에서 받아 갱신 (서비스 계정 키 필요)
npm run convert -- xlsx  # data-source/Web_Page_Data_261208.xlsx 에서 갱신
npm run check:sheets     # 시트 연결·검증만 확인
```

## Apps Script 웹 앱을 고칠 때

연구소 계정(climateeconlabweb@gmail.com) → script.google.com → "사이트 데이터 API".
코드를 고친 뒤 **배포 → 배포 관리 → 수정(연필) → 버전: 새 버전 → 배포** 해야 주소가 유지된 채 반영된다.
(새 배포를 만들면 주소가 바뀌어 `src/lib/dataset.ts`의 `LIVE_DATA_URL`도 바꿔야 한다.)

## 컬럼/단위 변경 시 수정 위치

| 변경 | 수정 위치 |
|---|---|
| 탭 이름 | `src/lib/parse.ts`의 `TABS` + `scripts/sheet-live-data.gs`의 `TABS` (웹 앱 새 버전 배포) |
| 단위 표기·달러 환산 | `src/data/config.ts` |
| 시도 이름 | `src/lib/parse.ts`의 `SIDO`, `src/components/SidoMap.tsx`의 `SIDO_BY_PREFIX` |

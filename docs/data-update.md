# 데이터 교체 절차 (PRD §6.3)

평상시 데이터는 **구글 시트를 고친 뒤 시트 메뉴 [사이트 반영] → [지금 배포]를 누르면 2~3분 뒤 반영**된다
(`scripts/sheet-deploy-button.gs`). 버튼을 잊어도 GitHub Actions가 몇 시간 간격으로 자동 반영한다.

- 결과가 아직 안 나온 모형은 숫자 칸(mean~p95)을 **모두 비워 두면** 사이트에서 숨겨진다. 채우면 다시 나타난다.
  일부 칸만 비면 오타로 보고 배포를 멈춘다(사이트는 직전 데이터 유지).
- 공개 저장소는 60일간 커밋이 없으면 예약 실행이 꺼지므로 `keepalive.yml`이 매월 빈 커밋을 남긴다.
아래 절차는 엑셀 원본으로 데이터를 통째로 교체할 때만 쓴다.

## 절차

1. **새 엑셀을 `data-source/`에 배치**
   - 동일 파일명으로 교체하는 것이 기본: `Sample_National_and_Global (1).xlsx`, `Sample_Regional (1).xlsx`
   - 파일명이 다르면 `scripts/convert-data.ts` 상단의 `NAT` / `REG` 경로 상수를 수정
2. **변환 실행**: `npm run convert`
   - 검증 항목: 모형마다 SCC 9조합·Damage 144행(9조합 × 16년)이 전부 채워졌거나 전부 비었는지, Regional 지역 수 220 이상, 값 컬럼 존재
   - 검증 실패 시 오류 목록이 출력되고 `src/data/dataset.json`은 갱신되지 않음 → 데이터 문제를 고객사에 회신
3. **로컬 확인**: `npm run dev` 또는 `npm run build:pages`로 정적 산출물 점검
4. **운영 반영**: `main`에 커밋·푸시하면 GitHub Actions가 빌드·배포한다
   (Actions 탭에서 수동 실행도 가능)

## 컬럼/단위 변경 시 수정 위치

| 변경 | 수정 위치 |
|---|---|
| Regional 값 컬럼명 확정 (현재 test_var1) | `src/lib/parse.ts`의 `normalizeRegionalRows` 정규식 |
| 단위(천 원/만 원)·환율 확정 | `src/data/config.ts` |
| SCC에 연도 축 추가 | `src/lib/types.ts`의 `SccRow.year` 활용 + 변환 스크립트에 검증 추가 |

## 리허설 기록

| 일시 | 내용 | 결과 |
|---|---|---|
| 2026-08-09 | KOR_SCC 첫 행 mean 3.9671181 → 9999.123 수정 후 `npm run convert` → dataset.json 반영 확인 → 원본 복원 후 재변환으로 원복 확인 | 성공 (검증 리포트 정상, AC-12 충족) |

// 단위 — 시트의 단위(SCC 천 원/tCO₂eq, 피해비용 조 원)를 그대로 쓴다.
// 달러는 빌드 시점 환율로 환산: 원 단위 값 × perUsd ÷ 환율
//   SCC   천 원 → USD      : × 1,000 ÷ 환율
//   피해비용 조 원 → 억 달러 : × 10^12 ÷ 환율 ÷ 10^8 = × 10,000 ÷ 환율
export const UNIT_CONFIG = {
  scc: { label: '천 원/tCO₂eq', usdLabel: 'USD/tCO₂eq', perUsd: 1000 },
  damage: { label: '조 원', usdLabel: '억 달러', perUsd: 10000 },
}

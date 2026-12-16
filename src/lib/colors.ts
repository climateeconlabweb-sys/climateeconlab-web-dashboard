import type { Model } from './types'

// 모형 색은 연구소 시안(RICE 빨강·FUND 노랑·PAGE 초록·WITCH 파랑·앙상블 분홍보라)을 따르고
// 색각 이상 검사(dataviz validate_palette)를 통과한 단계로 맞췄다. 값은 theme.css
export const MODEL_COLOR: Record<Model, string> = {
  RICE: 'var(--model-rice)',
  FUND: 'var(--model-fund)',
  PAGE: 'var(--model-page)',
  WITCH: 'var(--model-witch)',
  앙상블: 'var(--model-ens)',
}

/** 시나리오 지역 색 — 전국은 기준선이라 먹색, 나머지는 선택한 순서대로 이 순서로 배정 */
export const NATION_COLOR = 'var(--ink)'
export const REGION_COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948']

/** 지도·히트맵 순차 램프 (ColorBrewer YlOrRd) — theme.css의 --map-1~7과 같은 값 */
export const MAP_RAMP = ['#ffffb2', '#fed976', '#feb24c', '#fd8d3c', '#fc4e2a', '#e31a1c', '#b10026']

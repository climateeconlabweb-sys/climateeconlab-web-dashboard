import { describe, it, expect } from 'vitest'
import { quantileThresholds, binIndex } from '@/lib/stats'

describe('quantileThresholds/binIndex (히트맵 7구간)', () => {
  const values = Array.from({ length: 70 }, (_, i) => i + 1) // 1..70
  it('내부 경계 6개를 만들고 구간마다 칸 수가 비슷하다', () => {
    const t = quantileThresholds(values, 7)
    expect(t).toHaveLength(6)
    const counts = Array(7).fill(0)
    values.forEach((v) => counts[binIndex(v, t)]++)
    counts.forEach((c) => expect(c).toBe(10))
  })
})

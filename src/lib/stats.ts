import { quantileSorted } from 'd3-array'

export function quantileThresholds(values: number[], bins = 7): number[] {
  const sorted = [...values].sort((a, b) => a - b)
  return Array.from({ length: bins - 1 }, (_, i) => quantileSorted(sorted, (i + 1) / bins)!)
}

export function binIndex(value: number, thresholds: number[]): number {
  let i = 0
  while (i < thresholds.length && value > thresholds[i]) i++
  return i
}

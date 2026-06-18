import { describe, it, expect } from 'vitest'

function carbonCalc(km) {
  return km * 0.21
}

describe('Carbon Calculator', () => {
  it('calculates carbon correctly', () => {
    expect(carbonCalc(10)).toBe(2.1)
  })

  it('handles zero input', () => {
    expect(carbonCalc(0)).toBe(0)
  })
})
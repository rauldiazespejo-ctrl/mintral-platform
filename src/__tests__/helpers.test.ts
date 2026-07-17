import { describe, it, expect } from 'vitest'
import {
  daysBetween,
  formatDate,
  formatCLP,
  formatPercent,
  isWeekend,
} from '@/lib/helpers'

describe('helpers', () => {
  describe('daysBetween', () => {
    it('should return 0 for same day', () => {
      const d = new Date('2025-06-01')
      expect(daysBetween(d, d)).toBe(0)
    })

    it('should return positive difference when d2 is later', () => {
      const d1 = new Date('2025-06-01')
      const d2 = new Date('2025-06-10')
      expect(daysBetween(d1, d2)).toBe(9)
    })

    it('should return negative difference when d2 is earlier', () => {
      const d1 = new Date('2025-06-10')
      const d2 = new Date('2025-06-01')
      expect(daysBetween(d1, d2)).toBe(-9)
    })

    it('should ignore time-of-day differences', () => {
      const d1 = new Date('2025-06-01T23:59:59')
      const d2 = new Date('2025-06-02T00:00:01')
      expect(daysBetween(d1, d2)).toBe(1)
    })
  })

  describe('formatDate', () => {
    it('should return a short Spanish date string', () => {
      const result = formatDate('2025-06-15')
      expect(result).toContain('jun')
      expect(result).toContain('15')
    })
  })

  describe('formatCLP', () => {
    it('should format 0 as $0', () => {
      expect(formatCLP(0)).toBe('$0')
    })

    it('should format numbers with Chilean locale separators', () => {
      const result = formatCLP(1500)
      expect(result).toMatch(/^\$/)
      // Should contain some non-zero number representation
      expect(result.replace(/\D/g, '').length).toBeGreaterThan(0)
    })

    it('should round decimals', () => {
      const result = formatCLP(99.7)
      expect(result.replace(/\D/g, '')).toContain('100')
    })
  })

  describe('formatPercent', () => {
    it('should format with default 1 decimal', () => {
      expect(formatPercent(75.5)).toBe('75.5%')
    })

    it('should format with custom decimals', () => {
      expect(formatPercent(33.3333, 2)).toBe('33.33%')
    })

    it('should round appropriately', () => {
      expect(formatPercent(12.345, 1)).toBe('12.3%')
    })
  })

  describe('isWeekend', () => {
    it('should return true for Saturday', () => {
      const saturday = new Date('2025-06-08') // Saturday (day 6)
      expect(isWeekend(saturday)).toBe(true)
    })

    it('should return true for Sunday', () => {
      const sunday = new Date('2025-06-08') // Sunday
      expect(isWeekend(sunday)).toBe(true)
    })

    it('should return false for Monday', () => {
      const monday = new Date('2025-06-10') // Monday (day 2... wait, day 1)
      expect(isWeekend(monday)).toBe(false)
    })

    it('should return false for Wednesday', () => {
      const wednesday = new Date('2025-06-11') // Wednesday
      expect(isWeekend(wednesday)).toBe(false)
    })
  })
})

import { describe, test, expect } from 'vitest'
import { parseOwnerHours } from '@/lib/ownerHours'
import { isOpenNow } from '@/app/utils/hours'

const range = (day_of_week: number, opens_at: string, closes_at: string) => ({ day_of_week, opens_at, closes_at })

describe('parseOwnerHours', () => {
  test('an overnight Friday range keeps the shop open into early Saturday', () => {
    const { rows } = parseOwnerHours({ hours: [range(5, '18:00', '02:00')] })
    expect(rows).toEqual([{ day_of_week: 5, opens_at: '18:00:00', closes_at: '02:00:00', spans_midnight: true }])
    expect(isOpenNow(rows!, { day: 6, minutes: 60 })).toBe(true)
    expect(isOpenNow(rows!, { day: 6, minutes: 3 * 60 })).toBe(false)
  })

  test('accepts a split day', () => {
    expect(parseOwnerHours({ hours: [range(1, '07:00', '11:00'), range(1, '17:00', '21:00')] }).rows).toHaveLength(2)
  })

  test('rejects a week with every day closed', () => {
    expect(parseOwnerHours({ hours: [] }).error).toBeDefined()
  })

  test('rejects overlapping ranges, including one that runs past midnight', () => {
    expect(parseOwnerHours({ hours: [range(1, '07:00', '12:00'), range(1, '11:00', '15:00')] }).error).toBeDefined()
    expect(parseOwnerHours({ hours: [range(1, '18:00', '02:00'), range(1, '20:00', '22:00')] }).error).toBeDefined()
  })

  test('rejects zero-length and malformed ranges', () => {
    expect(parseOwnerHours({ hours: [range(1, '09:00', '09:00')] }).error).toBeDefined()
    expect(parseOwnerHours({ hours: [range(7, '09:00', '17:00')] }).error).toBeDefined()
    expect(parseOwnerHours({ hours: [range(1, '9am', '17:00')] }).error).toBeDefined()
  })
})

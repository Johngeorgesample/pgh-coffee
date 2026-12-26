import { describe, expect, it } from 'vitest'
import { joinLineup, nextShop, recapOf } from '@/app/utils/adventRecap'
import type { SavedCup } from '@/app/components/advent/TastingJournal'
import { ADVENT_LINEUP, adventCoffeeId } from '@/data/advent'
import type { DbShop } from '@/types/shop-types'

const saved = (day: number, rating: number, extra: Partial<SavedCup> = {}): SavedCup => ({
  coffee_id: adventCoffeeId(day), rating, tasted: [], method: null, body: null, heard_of_roaster: null, ...extra,
})

const recap = (...cups: SavedCup[]) => recapOf(joinLineup(cups))

const shop = (uuid: string, companyID: string | null) =>
  ({ uuid, company: companyID ? { id: companyID } : null }) as DbShop

describe('recapOf', () => {
  it('keeps every cup tied for the top, leading with a roaster they had never heard of', () => {
    const { top } = recap(saved(3, 5, { heard_of_roaster: true }), saved(7, 5, { heard_of_roaster: false }), saved(9, 4))
    expect(top.map(cup => cup.day.day)).toEqual([7, 3])
  })

  it('counts and suggests a roaster with two jars once', () => {
    const repeated = ADVENT_LINEUP.filter(day => ADVENT_LINEUP.filter(other => other.roasterName === day.roasterName).length > 1)
    const { roasterName } = repeated[0]
    const jars = repeated.filter(day => day.roasterName === roasterName)
    const { newRoasters, next } = recap(...jars.map(({ day }) => saved(day, 5, { heard_of_roaster: false })))
    expect(newRoasters).toEqual([roasterName])
    expect(next).toHaveLength(1)
  })

  it('does not send people to a roaster whose coffee they disliked', () => {
    expect(recap(saved(3, 2)).next).toEqual([])
  })

  it('merges tasting notes that differ only by case', () => {
    expect(recap(saved(1, 4, { tasted: ['Fig', 'Chocolate'] }), saved(2, 4, { tasted: ['chocolate'] })).palate[0]).toBe('Chocolate')
  })
})

describe('nextShop', () => {
  const roaster = { company_id: 'own', shops: [shop('stockist', 'other'), shop('flagship', 'own'), shop('second', 'own')] }

  it("prefers one of the roaster's own shops they have not been to", () => {
    expect(nextShop(roaster, new Set())?.uuid).toBe('flagship')
    expect(nextShop(roaster, new Set(['flagship']))?.uuid).toBe('second')
  })

  it("sends them back to the roaster's own shop rather than to a cafe that serves it", () => {
    expect(nextShop(roaster, new Set(['flagship', 'second']))?.uuid).toBe('flagship')
  })

  it('falls back to an unvisited cafe, then nothing, for a roaster with no shop of its own', () => {
    const wholesaler = { company_id: null, shops: [shop('first', 'other'), shop('next', null)] }
    expect(nextShop(wholesaler, new Set(['first']))?.uuid).toBe('next')
    expect(nextShop(wholesaler, new Set(['first', 'next']))).toBeUndefined()
  })
})

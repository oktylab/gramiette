import { describe, expect, it } from 'vitest'
import { type Left, type Portion, whatFits } from '@/features/today/whatFits'

const OATS = { name: 'Oats', energy: 300, protein: 10 }
const TUNA = { name: 'Tuna', energy: 120, protein: 27 }
const TOFU = { name: 'Tofu', energy: 240, protein: 26 }
const CAKE = { name: 'Cake', energy: 450, protein: 5 }
const names = (portions: Portion[], left: Left): string[] => whatFits(portions, left).map(({ name }) => name)

describe('what fits into the rest of the day', () => {
  // g of protein in 100 kcal: tuna 22.5, tofu 10.8, oats 3.3, cake 1.1
  it('is the leanest protein while a lot of it is missing', () => {
    expect(names([OATS, CAKE, TOFU, TUNA], { energy: 600, protein: 15 })).toEqual(['Tuna', 'Tofu', 'Oats'])
  })

  // 0.6 of 500 is 300 kcal. Off that by a share of 500: oats 0, tofu 0.12, cake 0.3, tuna 0.36; and 5 times the g of
  // protein in a kcal on top: 0.17, 0.54, 0.06, 1.13
  it('is what uses up most of the energy when the protein is nearly there', () => {
    expect(names([CAKE, OATS, TOFU, TUNA], { energy: 500, protein: 14 })).toEqual(['Tuna', 'Tofu', 'Oats'])
    expect(names([CAKE, OATS], { energy: 500, protein: undefined })).toEqual(['Oats', 'Cake'])
  })

  it('goes over by a twentieth at most', () => {
    expect(names([OATS], { energy: 286, protein: 50 })).toEqual(['Oats'])
    expect(names([OATS], { energy: 285, protein: 50 })).toEqual([])
  })

  it('is nothing at the end of a day', () => {
    const bite = { name: 'Bite', energy: 20, protein: 1 }
    expect(names([bite], { energy: 80, protein: undefined })).toEqual(['Bite'])
    expect(names([bite], { energy: 79, protein: 40 })).toEqual([])
  })

  it('is no food whose energy nobody knows, and each food once', () => {
    const small = { ...TUNA, energy: 60, protein: 13 }
    expect(names([{ name: 'Soup' }, TUNA, small], { energy: 400, protein: 30 })).toEqual(['Tuna'])
  })

  it('needs no target', () => {
    expect(names([CAKE, TOFU], { energy: undefined, protein: undefined })).toEqual(['Tofu', 'Cake'])
  })
})

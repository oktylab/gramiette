import { describe, expect, it } from 'vitest'
import { readTfda } from '@/clients/foodTables/tfda'

const read = (values: Record<string, string>): unknown => readTfda({ id: '1', en: 'Tea', icon: 'tea', values })

describe('the food table of Taiwan', () => {
  it('adds up the three forms of vitamin K, and marks a sum that lacks one', () => {
    const energy = { 修正熱量: '20' }
    const whole = { 維生素K1: '1', '維生素K2(MK-4)': '2', '維生素K2(MK-7)': '3' }
    expect(read({ ...energy, ...whole })).toMatchObject({ nutrients: { vitamin_k: 6 }, nutrientFlags: {} })
    expect(read({ ...energy, 維生素K1: '1' })).toMatchObject({
      nutrients: { vitamin_k: 1 },
      nutrientFlags: { vitamin_k: 'partial' },
    })
  })

  it('takes the plain energy for a food without the one that counts fibre', () => {
    expect(read({ 熱量: '30' })).toMatchObject({ nutrients: { energy: 30 } })
    expect(read({ 熱量: '30', 修正熱量: '20' })).toMatchObject({ nutrients: { energy: 20 } })
  })

  it('marks what is an estimate and what stands for something close', () => {
    expect(read({ 熱量: '30', 鈣: '~4', '視網醇當量(RE)': '5' })).toMatchObject({
      nutrients: { calcium: 4, vitamin_a: 5 },
      nutrientFlags: { calcium: 'estimated', vitamin_a: 'estimated' },
    })
  })
})

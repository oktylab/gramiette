import { describe, expect, it } from 'vitest'
import { guidesFor } from '@/rules/supplements/guidesFor'
import { product } from '../../builders/supplements'

const fits = (...told: Parameters<typeof product>): string[] => guidesFor(product(...told)).map(({ id }) => id)

describe('which entries of the guide fit a product', () => {
  it('goes by the name, in both languages, with accents and hyphens', () => {
    expect(fits('Micronised Creatine 500 g')).toEqual(['creatine'])
    expect(fits('Bêta-Alanine')).toEqual(['beta-alanine'])
    expect(fits('Vinaigre de cidre en gélules')).toEqual(['apple-cider-vinegar'])
  })

  it('knows a poison by its chemical name', () => {
    expect(fits('2,4-Dinitrophenol')).toEqual(['dnp'])
  })

  it('lists what is in a blend, what can harm first', () => {
    expect(fits('Shred X', 'preworkout', 'Caffeine anhydrous', 'Beta-Alanine', 'Yohimbine HCl')).toEqual([
      'fat-burners',
      'caffeine',
      'beta-alanine',
    ])
  })

  it('does not call a whey protein BCAA because its label lists leucine', () => {
    expect(fits('Gold 100%', 'protein', 'Leucine', 'Glutamine')).toEqual(['protein-powder'])
  })

  it('does not call a multivitamin vitamin D, but knows a product with nothing else in it', () => {
    expect(fits('Daily multi', 'multivitamin', 'Vitamin D3', 'Zinc')).toEqual([])
    expect(fits('Sun drops', 'vitamin', 'Vitamin D3')).toEqual(['vitamin-d'])
  })

  it('does not match what a product says it leaves out, or a word inside another', () => {
    for (const name of ['Pump, caffeine free', 'Pump sans caféine', 'Claw balm', '0 mg caffeine'])
      expect(fits(name), name).toEqual([])
    for (const name of ['200 mg caffeine', 'Volcano caffeine']) expect(fits(name), name).toEqual(['caffeine'])
  })

  it('has nothing to say about a product it does not know', () => {
    expect(fits('Zinc 15')).toEqual([])
  })
})

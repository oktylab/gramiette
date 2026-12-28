import { describe, expect, it } from 'vitest'
import { blankRow } from '@/features/supplements/label/label'
import { renamed } from '@/features/supplements/label/renamed'
import { translator } from '@/i18n'
import { COMPOUNDS } from '../../../builders/compounds'

const t = translator('en')

describe('typing the name of an ingredient', () => {
  it('chooses what it most likely means', () => {
    expect(renamed(blankRow(), 'Magnesium citrate', COMPOUNDS, t)).toMatchObject({
      basis: 'compound',
      compound: 'magnesium_citrate',
      nutrient: '',
    })
    expect(renamed(blankRow(), 'Zinc', COMPOUNDS, t)).toMatchObject({ basis: 'nutrient', nutrient: 'zinc' })
    expect(renamed(blankRow(), 'Ashwagandha', COMPOUNDS, t)).toMatchObject({ basis: 'ingredient', nutrient: '' })
    expect(renamed(blankRow(), ' ', COMPOUNDS, t)).toMatchObject({ basis: 'nutrient', nutrient: '' })
  })

  it('does not undo a choice made by hand', () => {
    const row = { ...blankRow(), basis: 'ingredient' as const, set: true }
    expect(renamed(row, 'Magnesium citrate', COMPOUNDS, t)).toEqual({ ...row, name: 'Magnesium citrate' })
  })
})

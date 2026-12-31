import { describe, expect, it } from 'vitest'
import { amountColumns } from '@/frontend/features/progress/utils/charts/progressAmountColumns'
import { translator } from '@/shared/i18n/language/translator'
import { formatOf } from '../../../../../plugins/builders/formats'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('amountColumns, the columns of an amount', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave a day without a number empty, and call an incomplete one a minimum', () => {
    const columns = amountColumns(
      [
        { date: '2026-10-12', value: 8 },
        { date: '2026-10-13', value: null },
        { date: '2026-10-14', value: 5, isLeast: true },
      ],
      'mg',
      translator('en'),
      formatOf(),
    )
    expect(columns.map(({ first, value, text }) => ({ first, value, text }))).toEqual([
      { first: '2026-10-12', value: 8, text: '8 mg' },
      { first: '2026-10-13', value: null, text: null },
      { first: '2026-10-14', value: 5, text: '5+ mg' },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are none for no days', () => {
    expect(amountColumns([], 'mg', translator('en'), formatOf())).toEqual([])
  })
})

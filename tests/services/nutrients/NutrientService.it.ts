import { nutrients } from '@/contracts/nutrients'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { END } from '../../plugins/builders/nutrientDays'
import { it as base } from '../../plugins/it'

export const it = base
  .extend(
    'report',
    ({ app }) =>
      (from = addDays(END, -6)) =>
        app.ask(nutrients.report, { query: { from, to: END } }),
  )
  .extend(
    'about',
    ({ report }) =>
      async (code: DriCode) =>
        (await report()).items.find((item) => item.code === code),
  )

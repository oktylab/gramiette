import { describe, expect } from 'vitest'
import { profile } from '@/shared/schemas/profile/profile'
import { logged } from '../../../plugins/builders/diaryLines'
import { plain } from '../../../plugins/builders/foods'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('bread', { auto: true }, async ({ app }) => {
  await newcomer(app)
  const slice = { id: 'slice', label: '1 slice', quantity: 38, unit: 'g' } as const
  const pack = { id: 'pack', label: '330.0g', quantity: 330, unit: 'g' } as const
  const bread = await app.stored(plain('bread', 'Bread', 250, { servings: [slice, pack] }))
  await logged(app, bread, 150)
  await logged(app, bread, 1, { unit: 'serving:slice' })
  await logged(app, bread, 2, { unit: 'serving:slice' })
  await logged(app, bread, 2, { unit: 'serving:pack' })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the amount of an entry', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is said as a person would', async ({ page }) => {
    await page.open('/')
    for (const amount of ['150 g', '1 slice', '2 × slice', '2 × 330 g'])
      expect.soft(page.text(), amount).toContain(`Bread ${amount}`)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is said in French, though the food table is English', async ({ app, page }) => {
    await app.ask(profile.change, { body: { locale: 'fr' } })
    await page.open('/')
    expect(page.text()).toContain('Bread 1 tranche')
    expect(page.text()).toContain('Bread 2 × tranche')
  })
})

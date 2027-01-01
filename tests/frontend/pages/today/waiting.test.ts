import { describe, expect, onTestFinished } from 'vitest'
import { targets } from '@/shared/schemas/energy/targets'
import { TODAY } from '../../../plugins/clock'
import { newcomer } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
import { answersLate, openAlone } from '../../../plugins/slowEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Today before its answers are there', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is all grey and then all there, with a row for each meal, and never grey again', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/wiki')
    answersLate(20, 90, 50, 160, 30)
    const seen: string[] = []
    const watch = new MutationObserver(() => {
      const [card, below] = [...document.querySelectorAll('[data-day-pages] > :not([inert])')]
      const days = document.querySelector('[data-noswipe]')
      if (!card || !below || !days || below.closest('[style*="display: none"]')) return
      const [meal] = below.querySelectorAll(String.raw`.group\/meal`)
      const parts = Object.entries({ card, days, meals: meal?.parentElement ?? below })
      const grey = parts.filter(([, part]) => part.querySelector('.react-loading-skeleton')).map(([name]) => name)
      const meals = below.querySelectorAll(String.raw`.group\/meal`).length
      const now = `${meals} meals, grey: ${grey.join(' ') || 'nothing'}`
      if (seen.at(-1) !== now) seen.push(now)
    })
    watch.observe(document.body, { subtree: true, childList: true, attributes: true })
    onTestFinished(() => watch.disconnect())

    await openAlone(page, '/')
    expect(seen).toEqual(['4 meals, grey: card days meals', '4 meals, grey: nothing'])
    expect(document.querySelectorAll('.react-loading-skeleton'), 'and what lies below').toHaveLength(0)
    expect(page.text(), 'with nothing remembered it comes with the rest').toContain('Set a target')
    await page.tap('Sunday 27 December')
    expect(page.text()).toMatch(/^Yesterday Sunday 27 December/)
    await page.tap('Activity', 'Today')
    expect(seen).toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers a target from the first moment on, also right after the setup, and never to who has one', async ({
    app,
    page,
  }) => {
    const first: string[] = []
    const watch = new MutationObserver(() => {
      const text = page.text()
      if (location.pathname === '/' && text.startsWith('Today')) first.push(text.slice(0, 60))
    })
    watch.observe(document.body, { subtree: true, childList: true })
    onTestFinished(() => watch.disconnect())

    await page.open('/welcome')
    await page.tap('Skip')
    await page.open('/')
    expect(first[0], 'the setup has asked before').toMatch(/^Today Monday 28 December Set a target/)
    expect(page.text()).toMatch(/^Today Monday 28 December Set a target Day details/)

    first.length = 0
    answersLate(60)
    await page.open('/wiki')
    await openAlone(page, '/')
    expect(first[0], 'the phone remembers it').toMatch(/^Today Monday 28 December Set a target/)

    const numbers = { energy: 2000, protein: 100, carbohydrate: 250, fat: 60 }
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: numbers, source: 'manual' } })
    answersLate(60)
    await page.open('/wiki')
    await openAlone(page, '/')
    expect(page.text(), 'what the engine says wins').not.toContain('Set a target')
    first.length = 0
    answersLate(60)
    await page.open('/wiki')
    await openAlone(page, '/')
    expect(first.join(), 'and is remembered').not.toContain('Set a target')
  })
})

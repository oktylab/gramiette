import { describe, expect, it as base } from 'vitest'
import { confirm, questions } from '@/page/app/confirm'

const it = base.extend('erase', { title: 'Erase everything?', action: 'Erase', cancel: 'Cancel', danger: true })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('confirm', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the question until it is answered', async ({ erase }) => {
    const shown: (string | undefined)[] = []
    const forget = questions.subscribe(() => shown.push(questions.now()?.title))
    const answer = confirm(erase)
    expect(questions.now()).toMatchObject(erase)
    questions.now()?.answer(true)
    expect(await answer).toBe(true)
    expect(questions.now()).toBeNull()
    expect(shown).toEqual(['Erase everything?', undefined])
    forget()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers an older question with no when a new one comes', async ({ erase }) => {
    const older = confirm(erase)
    const newer = confirm({ ...erase, title: 'Restore this backup?' })
    expect(await older).toBe(false)
    expect(questions.now()?.title).toBe('Restore this backup?')
    questions.now()?.answer(false)
    expect(await newer).toBe(false)
  })
})

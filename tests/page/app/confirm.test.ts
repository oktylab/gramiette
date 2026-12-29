import { describe, expect, it as base } from 'vitest'
import { confirm, questions } from '@/page/app/confirm'

/** `erase`: a question */
const it = base.extend('erase', { title: 'Erase everything?', action: 'Erase', cancel: 'Cancel', danger: true })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('confirm', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows the question until it is answered', async ({ erase }) => {
    const shown: (string | undefined)[] = []
    const forget = questions.subscribe(() => shown.push(questions.current()?.title))
    const answer = confirm(erase)
    expect(questions.current()).toMatchObject(erase)
    questions.current()?.answer(true)
    expect(await answer).toBe(true)
    expect(questions.current()).toBeNull()
    expect(shown).toEqual(['Erase everything?', undefined])
    forget()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers an older question with no when a new one comes', async ({ erase }) => {
    const older = confirm(erase)
    const newer = confirm({ ...erase, title: 'Restore this backup?' })
    expect(await older).toBe(false)
    expect(questions.current()?.title).toBe('Restore this backup?')
    questions.current()?.answer(false)
    expect(await newer).toBe(false)
  })
})

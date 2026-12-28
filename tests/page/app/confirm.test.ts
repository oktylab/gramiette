import { expect, it, vi } from 'vitest'
import { confirm, questions } from '@/page/app/confirm'

const ERASE = { title: 'Erase everything?', action: 'Erase', cancel: 'Cancel', danger: true }

it('shows the question until it is answered', async () => {
  const listener = vi.fn()
  const forget = questions.subscribe(listener)
  const answer = confirm(ERASE)
  expect(questions.current()).toMatchObject(ERASE)
  questions.current()?.answer(true)
  expect(await answer).toBe(true)
  expect(questions.current()).toBeNull()
  expect(listener).toHaveBeenCalledTimes(2)
  forget()
})

it('answers an older question with no when a new one comes', async () => {
  const older = confirm(ERASE)
  const newer = confirm({ ...ERASE, title: 'Restore this backup?' })
  expect(await older).toBe(false)
  expect(questions.current()?.title).toBe('Restore this backup?')
  questions.current()?.answer(false)
  expect(await newer).toBe(false)
})

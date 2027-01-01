import { describe, expect, it, vi } from 'vitest'
import { restoreFile } from '@/frontend/services/phone/phoneRestoreFile'
import { neverAnswers } from '../../../plugins/slowEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('restoreFile', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives up on an engine that says nothing for two minutes, so that nobody waits for ever', async () => {
    const engine = neverAnswers()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    let code: unknown = 'waits'
    restoreFile(new File(['{}'], 'export.json')).catch((error: unknown) => {
      code = error instanceof Error && 'code' in error && error.code
    })
    await vi.waitFor(() => expect(engine.isAsked()).toBe(true))
    await vi.advanceTimersByTimeAsync(115_000)
    expect(code).toBe('waits')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(code).toBe('unreachable')
  })
})

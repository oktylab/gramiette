import { describe, expect, it as base, vi } from 'vitest'
import { z } from 'zod'
import { log } from '@/shared/core/Log'
import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { logPage } from '@/frontend/services/log/logPage'
import { callNative, listenNative } from '@/frontend/services/phone/phoneBridge'
import { linesIn, type LogLineSeen } from '../../../plugins/logLines'
import { openWindow } from '../../../plugins/screen/screenWindow'
import { stubPhone } from '../../../plugins/stubs/phone'
import { stubWorker } from '../../../plugins/stubWorker'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('kept', async ({}, { onCleanup }) => {
  const worker = stubWorker()
  const window = openWindow()
  vi.stubGlobal('ErrorEvent', window.ErrorEvent)
  const said = vi.spyOn(globalThis.window.console, 'error').mockReturnValue()
  const phone = stubPhone('Log', 'Pedometer')
  await logPage()
  onCleanup(async () => {
    log.stop()
    await window.happyDOM.close()
  })
  const linesOnPhone = async (): Promise<LogLineSeen[]> => {
    await vi.dynamicImportSettled()
    const added = phone.calls.filter(({ plugin, method }) => plugin === 'Log' && method === 'add')
    return linesIn(added.map(({ options }) => z.object({ lines: z.string() }).parse(options).lines).join(''))
  }
  return { worker, said, linesOnPhone, feels: phone.feels }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a screen, a sensor and a method of the phone that know nothing of the logs', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are in them, all under the id of the tap that began it', async ({ kept }) => {
    document.body.innerHTML = '<div role="dialog" tabindex="-1" aria-label="Steps"><button>Count</button></div>'
    const [sheet, button] = ['div', 'button'].map((name) => document.querySelector<HTMLElement>(name))
    const count = async (): Promise<void> => {
      await apiEngine.fetch('/api/v1/steps/2026-12-31')
      await callNative('Pedometer', 'reset', { to: 0 })
      listenNative('Pedometer', 'steps', () => undefined)
      kept.feels({ steps: 1 })
    }
    let counted = Promise.resolve()
    button?.addEventListener('click', () => void (counted = count()))
    sheet?.focus()
    button?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true }))
    button?.click()
    await counted

    const lines = await kept.linesOnPhone()
    expect(lines[0]).toMatchObject({ from: 'page', what: 'app', name: 'start', version: 'dev' })
    expect(lines).toContainEqual(expect.objectContaining({ what: 'screen', name: 'sheet dialog Steps' }))
    const tap = lines.find(({ name }) => name === 'tap button Count')
    expect(tap).toMatchObject({ what: 'touch' })
    const after = lines.slice(lines.findIndex(({ name }) => name === 'tap button Count') + 1)
    expect(after).toMatchObject([
      { what: 'engine', name: 'GET /api/v1/steps/2026-12-31', now: 'asked', id: `${tap?.id}.1` },
      { what: 'engine', name: 'GET /api/v1/steps/2026-12-31', now: 'answered', id: `${tap?.id}.1`, status: 200 },
      { what: 'phone', name: 'Pedometer.reset', now: 'asked', id: `${tap?.id}.2`, sent: { to: 0 } },
      { what: 'phone', name: 'Pedometer.reset', now: 'answered', id: `${tap?.id}.2` },
      { what: 'phone', name: 'Pedometer.steps', now: 'listening', id: tap?.id },
      { what: 'phone', name: 'Pedometer.steps', told: { steps: 1 }, id: tap?.id },
    ])
    expect(kept.worker.asked.at(-1)?.headers, 'the engine is told the id').toMatchObject({
      'x-log-id': `${tap?.id}.1`,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what nobody caught, a file that did not come and what React complains about', async ({ kept }) => {
    window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('nobody waits') }))
    window.dispatchEvent(new ErrorEvent('error', { error: new RangeError('too far') }))
    window.console.error('A key is missing')
    const lines = await kept.linesOnPhone()
    expect(kept.said).toHaveBeenCalledWith('A key is missing')
    const failures = lines.flatMap(({ failed }) => (failed === undefined ? [] : [failed]))
    expect(failures).toMatchObject([{ said: 'nobody waits' }, { said: 'too far' }, ['A key is missing']])
  })
})

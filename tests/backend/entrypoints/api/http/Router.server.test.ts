import { describe, expect, vi } from 'vitest'
import { z } from 'zod'
import { LOG } from '@/shared/config/system/log'
import { endpoint } from '@/shared/core/endpoint'
import { log } from '@/shared/core/Log'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { GROUPS } from '@/backend/entrypoints/api/http/routes.gen'
import { Router } from '@/backend/entrypoints/api/http/Router'
import { httpServer } from '../../../../plugins/httpServer'
import { it as base } from '../../../../plugins/it'
import { linesIn, type LogLineSeen } from '../../../../plugins/logLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('server', async ({ app: _app }, { onCleanup }) => {
  const count = endpoint({
    method: 'GET',
    path: '/api/v1/steps/[day]',
    params: z.object({ day: z.string() }),
    answer: z.object({ steps: z.number() }),
    errors: [],
  })
  const broken = endpoint({ method: 'GET', path: '/api/v1/broken', answer: z.object({}), errors: [] })
  const steps = routes(
    { count, broken },
    {
      count: () => Promise.resolve({ steps: 4200 }),
      broken: () => Promise.reject(new TypeError('no steps')),
    },
  )
  const router = new Router([...GROUPS, steps])
  let text = ''
  log.start({ from: 'server', run: 'server', limits: LOG, clock: Date.now, send: (lines) => void (text += lines) })
  const server = await httpServer((request) => router.answer(request))
  onCleanup(() => {
    log.stop()
    server.close()
  })
  const linesSent = (): LogLineSeen[] => {
    log.flush()
    return linesIn(text)
  }
  return { linesSent, ask: (path: string, id: string) => server.ask(path, { [LOG.header]: id }) }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('an endpoint that knows nothing of the logs, on a server of its own', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is logged under the id the phone gave its request, down to the database', async ({ server }) => {
    expect(await server.ask('/api/v1/steps/2026-12-31', 'phone.3.7')).toBe(200)
    const [line] = server.linesSent()
    expect(line).toMatchObject({
      from: 'server',
      what: 'answer',
      name: 'GET /api/v1/steps/2026-12-31',
      id: 'phone.3.7',
      now: 'answered',
      status: 200,
      sent: { day: '2026-12-31' },
      gave: { steps: 4200 },
    })
    expect(line?.steps).toContainEqual(expect.objectContaining({ sql: 'select profiles', rows: 0 }))
    expect(line?.steps, 'inside its transaction too').toContainEqual(
      expect.objectContaining({ sql: 'insert profiles' }),
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what failed, where, and what was refused', async ({ server }) => {
    vi.spyOn(console, 'error').mockReturnValue()
    expect(await server.ask('/api/v1/broken', 'phone.4.1')).toBe(500)
    expect(await server.ask('/api/v1/nothing', 'phone.4.2')).toBe(404)
    const lines = server.linesSent()
    const at: unknown = expect.arrayContaining([expect.stringContaining('Router.server.test.ts')])
    expect(lines.find(({ id }) => id === 'phone.4.1')).toMatchObject({
      now: 'failed',
      status: 500,
      failed: { error: 'TypeError', said: 'no steps', at },
    })
    expect(lines.find(({ id }) => id === 'phone.4.2')).toMatchObject({ status: 404, failed: { code: 'not_found' } })
  })
})

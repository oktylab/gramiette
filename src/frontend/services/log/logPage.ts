import { LOG } from '@/shared/config/system/log'
import { log } from '@/shared/core/Log'
import { logNetwork } from '@/shared/core/logNetwork'
import { logWorld } from '@/shared/core/logWorld'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function logPage(): Promise<void> {
  const run = Math.random().toString(36).slice(2, 6)
  log.start({ from: 'page', run, limits: LOG, clock: Date.now, send: (lines) => void send(lines).catch(() => null) })
  logWorld(window)
  window.fetch = logNetwork(window.fetch.bind(window))
  const { logWatch } = await import('./logWatch')
  logWatch(window)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function send(lines: string): Promise<void> {
  const { logPlacesHere } = await import('./logPlacesHere')
  const places = await logPlacesHere()
  await places.add(lines)
}

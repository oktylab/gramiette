import { LOG_FILE } from '@/frontend/config/log'
import { APP } from '@/shared/config/system/app'
import { log } from '@/shared/core/Log'
import { dayOf } from '@/shared/utils/days'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { logPlacesHere } from '@/frontend/services/log/logPlacesHere'
import type { PhoneFile } from '@/frontend/services/phone/phoneShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function youLogFile({ from, to }: UiSpan): Promise<PhoneFile> {
  log.flush()
  const places = await logPlacesHere()
  const head = {
    logs: `${APP.name} ${APP.version}`,
    made: new Date().toISOString(),
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    browser: navigator.userAgent,
    reading: 'One line is one thing that happened, its time is UTC. Lines with the same id belong together.',
  }
  const name = `${APP.id}-logs-${dayOf(new Date())}.${LOG_FILE.ending}`
  return places.make({ name, head: JSON.stringify(head), from, to })
}

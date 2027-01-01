import { LOG_PAGE } from '@/frontend/config/log'
import { navigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'
import { APP } from '@/shared/config/system/app'
import { log } from '@/shared/core/Log'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function logLife(window: Window): void {
  logStart(window)
  logScreens(window.location)
  logShown(window)
  logSlow()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function logStart({ navigator, screen, devicePixelRatio, innerWidth, innerHeight }: Window): void {
  log.note('app', 'start', {
    version: APP.version,
    browser: navigator.userAgent,
    page: [innerWidth, innerHeight],
    screen: [screen.width, screen.height, devicePixelRatio],
    language: navigator.language,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    cores: navigator.hardwareConcurrency,
    isOnline: navigator.onLine,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function logScreens(location: Location): void {
  let last = ''
  const tell = (): void => {
    const now = location.pathname + location.search
    if (now !== last) log.note('screen', now, { by: navigationPageHistory.last.kind })
    last = now
  }
  tell()
  navigationPageHistory.changes.subscribe(tell)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function logShown(window: Window): void {
  const { document } = window
  document.addEventListener('visibilitychange', () =>
    log.note('app', document.visibilityState, memoryOf(window.performance)),
  )
  for (const name of ['online', 'offline']) window.addEventListener(name, () => log.note('app', name))
  for (const name of ['webglcontextlost', 'webglcontextrestored'])
    window.addEventListener(name, () => log.note('app', name, memoryOf(window.performance)), true)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function logSlow(): void {
  const { slowFrameMs, scripts } = LOG_PAGE
  const [kind] = ['long-animation-frame', 'longtask'].filter((one) =>
    PerformanceObserver.supportedEntryTypes.includes(one),
  )
  if (!kind) return
  const observer = new PerformanceObserver((seen) => {
    for (const entry of seen.getEntries()) {
      if (entry.duration < slowFrameMs) continue
      const ran: unknown = 'scripts' in entry ? entry.scripts : []
      const longest = Array.isArray(ran) ? ran.slice(0, scripts).map((one: unknown) => scriptOf(one)) : []
      log.note('app', 'slow frame', { took: Math.round(entry.duration), ran: longest })
    }
  })
  observer.observe({ type: kind, buffered: true })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function scriptOf(one: unknown): unknown {
  if (typeof one !== 'object' || !one || !('invoker' in one) || !('duration' in one)) return null
  return { ms: Math.round(Number(one.duration)), by: one.invoker }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function memoryOf(performance: object): { memoryMb?: number } {
  const memory: unknown = 'memory' in performance && performance.memory
  if (typeof memory !== 'object' || !memory || !('usedJSHeapSize' in memory)) return {}
  return { memoryMb: Math.round(Number(memory.usedJSHeapSize) / 1e6) }
}

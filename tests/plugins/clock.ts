export const TODAY = '2026-12-28'

const RealDate = Date

const NOON = RealDate.parse(`${TODAY}T12:00:00+01:00`)

export function startClock(): void {
  const ahead = NOON - RealDate.now()
  const now = (): number => RealDate.now() + ahead
  globalThis.Date = new Proxy(RealDate, {
    construct: (real, given: unknown[], self): object => {
      const made: unknown = Reflect.construct(real, given.length > 0 ? given : [now()], self)
      return made instanceof RealDate ? made : new RealDate(now())
    },
    get: (real, key): unknown => (key === 'now' ? now : Reflect.get(real, key)),
  })
}

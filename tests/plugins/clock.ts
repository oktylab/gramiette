// The day all tests run on. Midday in Paris, the time zone of the tests, so that UTC and the person are on one day.
export const TODAY = '2026-12-28'

const RealDate = Date
const NOON = RealDate.parse(`${TODAY}T12:00:00+01:00`)

// It is noon, and from there the clock goes on: what was entered last has to be later than what came before.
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

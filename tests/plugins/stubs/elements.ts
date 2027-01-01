import { onTestFinished } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubElement(element: { prototype: object }, name: string, how: PropertyDescriptor): void {
  const { prototype } = element
  const before = Object.getOwnPropertyDescriptor(prototype, name)
  Object.defineProperty(prototype, name, { ...how, configurable: true })
  onTestFinished(() => {
    if (before) Object.defineProperty(prototype, name, before)
    else Reflect.deleteProperty(prototype, name)
  })
}

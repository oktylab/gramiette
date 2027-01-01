import { Fault } from './Fault'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function chosen<Name extends string>(asked: string[], known: Record<Name, unknown>): Name[] {
  const isKnown = (name: string): name is Name => name in known
  const names = Object.keys(known).filter(isKnown)
  const unknown = asked.filter((name) => !isKnown(name))
  if (unknown.length) throw new Fault(`Nothing here is called ${unknown.join(' or ')}.`, `Ask for ${names.join(', ')}.`)
  return names.filter((name) => !asked.length || asked.includes(name))
}

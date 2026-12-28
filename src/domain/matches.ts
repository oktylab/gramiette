import { plainText } from './plainText'

// Every word searched for has to be in the name, with or without its accents.
export function matches(name: string, search: string | null): boolean {
  const words = plainText(search ?? '')
    .split(/\s+/)
    .filter(Boolean)
  const plainName = plainText(name)
  return words.every((word) => plainName.includes(word))
}

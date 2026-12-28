import { plainText } from '@/domain/plainText'

// "L-Théanine" as "l theanine".
export const plainWords = (text: string): string =>
  plainText(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

// Whole words only: "vitamin b1" is not in "vitamin b12".
export function hasWords(text: string, words: string): boolean {
  return words !== '' && ` ${text} `.includes(` ${words} `)
}

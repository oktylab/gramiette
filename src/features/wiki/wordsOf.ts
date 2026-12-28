import { plainText } from '@/domain/plainText'

// What was typed, word by word, without capitals and accents.
export const wordsOf = (search: string): string[] => plainText(search).split(/\s+/).filter(Boolean)

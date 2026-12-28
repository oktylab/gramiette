import { useStoredText } from './useStoredText'

export function useStoredChoice<T extends string>(
  key: string,
  choices: readonly T[],
  first: T,
): [T, (choice: T) => void] {
  const [text, choose] = useStoredText(key)
  return [choices.find((choice) => choice === text) ?? first, choose]
}

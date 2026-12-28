// The known ones of a stored list, in its order and each once. Anything else in it says nothing.
export const known = <T>(list: unknown, ids: readonly T[]): T[] =>
  Array.isArray(list) ? [...new Set(list.flatMap((given) => ids.filter((id) => id === given)))] : []

const parsed = (color: string): number[] => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))

// So much of the first colour, from 0 to 1, over the second. Not see-through: a line that crosses itself stays one ink. Written like every
// other ink, because what fades out puts its last two figures behind it.
export function mixed(on: string, under: string, share: number): string {
  const ground = parsed(under)
  const parts = parsed(on).map((value, i) => Math.round(value * share + (ground[i] ?? 0) * (1 - share)))
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}

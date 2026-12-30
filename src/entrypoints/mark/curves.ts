export const clamp = (value: number, least: number, most: number): number => Math.min(most, Math.max(least, value))

export const mix = (from: number, to: number, share: number): number => from + (to - from) * share

// 0 to 1, slow at both ends.
export function eased(share: number): number {
  const x = clamp(share, 0, 1)
  return x * x * (3 - 2 * x)
}

// A push that comes and goes: 0, 1 in its middle, and 0 again.
export const bump = (at: number, from: number, long: number): number =>
  at > from && at < from + long ? Math.sin((Math.PI * (at - from)) / long) ** 2 : 0

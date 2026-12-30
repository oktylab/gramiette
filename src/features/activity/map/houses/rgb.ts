// Each part from 0 to 1, as the graphics chip takes it.
export const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)

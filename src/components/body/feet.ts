import { CM_PER_IN } from '@/domain/units'

export const INCHES = 12
const IN_PER_FT = INCHES
const MOST_INCHES = IN_PER_FT - 1

export interface Feet {
  feet: number
  inches: number
}

// To the inch.
export function cmToFeet(cm: number): Feet {
  const inches = Math.round(cm / CM_PER_IN)
  return { feet: Math.floor(inches / IN_PER_FT), inches: inches % IN_PER_FT }
}

// A twelfth inch would be a foot, so 11 is the most that can be typed.
export const feetToCm = ({ feet, inches }: Feet): number =>
  (feet * IN_PER_FT + Math.min(MOST_INCHES, inches)) * CM_PER_IN

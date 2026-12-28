import { cmToFeet } from './feet'

// 178 cm, or 5 ft 10.
export function heightText(cm: number, isImperial: boolean): string {
  if (!isImperial) return `${Math.round(cm)} cm`
  const { feet, inches } = cmToFeet(cm)
  return `${feet} ft ${inches}`
}

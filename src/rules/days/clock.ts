const HOUR = 60

export function minutesOf(time: string): number {
  const [hours = NaN, minutes = NaN] = time.split(':').map(Number)
  return hours * HOUR + minutes
}

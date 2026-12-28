interface Taken {
  /** HH:MM of the planned dose it was logged for */
  scheduledTime: string | null
}

// Which intake of the day fills each planned time: the one logged for it, else one logged without a time that is planned.
export function filledDoses<I extends Taken>(times: string[], intakes: readonly I[]): (I | undefined)[] {
  const spare = intakes.filter(({ scheduledTime }) => !scheduledTime || !times.includes(scheduledTime))
  const exact = times.map((time) => intakes.find(({ scheduledTime }) => scheduledTime === time))
  return exact.map((intake) => intake ?? spare.shift())
}

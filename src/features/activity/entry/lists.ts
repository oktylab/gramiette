export const replaced = <V>(list: V[], at: number, value: V): V[] => list.map((one, i) => (i === at ? value : one))
export const whole = (value: number | null): number => Math.round(value ?? 0)

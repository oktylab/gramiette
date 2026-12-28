// What is said about one place of a chart.
export interface Readout {
  when: string
  rows: { value: string; name?: string; color?: string }[]
}

export const readoutText = ({ when, rows }: Readout): string =>
  `${when}: ${rows.map(({ name, value }) => (name ? `${name} ${value}` : value)).join(', ')}`

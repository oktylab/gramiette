export const doneOn = (date: string): { query: { from: string; to: string } } => ({ query: { from: date, to: date } })

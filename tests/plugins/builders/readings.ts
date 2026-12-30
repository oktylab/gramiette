import type { Reading } from '@/contracts/readings'

export const readingOf = <K extends Reading['kind']>(kind: K, date: string, value: number): Reading & { kind: K } => ({
  id: '00000000-0000-4000-8000-000000000001',
  date,
  kind,
  value,
  note: null,
  source: 'typed',
  sourceApp: null,
})

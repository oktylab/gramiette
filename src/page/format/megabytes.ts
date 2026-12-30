import type { Fmt } from './makeFormat'

const MB = 1_000_000

export function megabytes(fmt: Pick<Fmt, 'num'>, bytes: number): string {
  const size = bytes / MB
  return fmt.num(size, size < 10 ? 1 : 0)
}

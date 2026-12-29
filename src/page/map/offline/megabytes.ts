import type { Fmt } from '@/page/format/format'

const MB = 1_000_000

// With a tenth below 10.
export function megabytes(fmt: Pick<Fmt, 'num'>, bytes: number): string {
  const size = bytes / MB
  return fmt.num(size, size < 10 ? 1 : 0)
}

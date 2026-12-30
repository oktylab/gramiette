import { vi } from 'vitest'

export function tooLate(): void {
  const signal = AbortSignal.abort(new DOMException('too late', 'TimeoutError'))
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(signal)
}

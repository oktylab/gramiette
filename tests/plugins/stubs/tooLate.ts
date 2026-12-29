import { vi } from 'vitest'

// From now on, until the test is over, every question to a service has used up its time before the answer comes.
export function tooLate(): void {
  const signal = AbortSignal.abort(new DOMException('too late', 'TimeoutError'))
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(signal)
}

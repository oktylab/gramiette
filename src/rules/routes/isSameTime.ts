export interface Span {
  /** moments, in ms */
  start: number
  end: number
}

// Nobody goes two ways at once: two that share half of the shorter one are the same, recorded by two apps.
export function isSameTime(one: Span, other: Span): boolean {
  const shared = Math.min(one.end, other.end) - Math.max(one.start, other.start)
  const shorter = Math.min(one.end - one.start, other.end - other.start)
  return shared > 0 && shared >= shorter / 2
}

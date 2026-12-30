// What most of those up to `over` before and after a place say, so that a chimney or a gap between two houses does not cut the
// way in crumbs.
export function evened(values: Uint8Array, over: number): boolean[] {
  return [...values].map((_, i) => {
    const near = values.subarray(Math.max(0, i - over), i + over + 1)
    return 2 * near.reduce((all, one) => all + one, 0) > near.length
  })
}

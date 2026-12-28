const SECTION_PX = 60

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same step between the blocks of a column.
export function gaps(screen) {
  for (const kind of ['.sect', '.card']) {
    const blocks = screen.all.filter((e) => e.matches(kind)).map((e) => ({ e, r: e.getBoundingClientRect() }))
    const steps = blocks.flatMap((block) => {
      const above = blockAbove(block, blocks)
      const at = above ? Math.round(block.r.top - above.r.bottom) : SECTION_PX
      return above && block.r.top - above.r.bottom < SECTION_PX ? [{ e: block.e, at }] : []
    })
    const usual = mostCommon(steps)
    for (const { e, at } of steps)
      if (Math.abs(at - usual.at) > 2) screen.say('UNEVEN GAP', e, `${at} px above it, ${usual.at} elsewhere`)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function blockAbove({ e, r }, blocks) {
  return blocks
    .filter((x) => !x.e.contains(e) && !e.contains(x.e))
    .filter((x) => x.r.bottom <= r.top + 1 && Math.abs(x.r.left - r.left) < 2)
    .sort((a, b) => b.r.bottom - a.r.bottom)[0]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Edges that almost line up: the cards of a column, and what starts the rows of one card.
export function edges(screen) {
  const cards = screen.all.filter((e) => e.matches('.card, .sect-b')).map((e) => ({ e, r: e.getBoundingClientRect() }))
  for (const side of ['left', 'right'])
    almost(
      screen,
      cards.map(({ e, r }) => ({ e, at: toHalf(r[side]) })),
      `${side} edge`,
    )
  for (const { e, r } of cards) {
    const starts = rowStarts(screen, e).filter((text) => text.r.left - r.left < 40)
    almost(
      screen,
      starts.map((text) => ({ e: text.e, at: toHalf(text.r.left) })),
      'text starts',
    )
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The texts of a card with nothing to their left.
function rowStarts(screen, card) {
  const inside = screen.texts.filter(
    ({ e }) =>
      card.contains(e) && !screen.scrollsSideways(e) && !['center', 'right', 'end'].includes(screen.css(e).textAlign),
  )
  const isLeftOf = (o, t) => o.left < t.left - 1 && o.top < t.bottom - 2 && o.bottom > t.top + 2
  return inside.filter((text) => !inside.some((other) => isLeftOf(other.r, text.r)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function almost(screen, items, edge) {
  const usual = mostCommon(items)
  if (!usual || usual.times < 2) return
  const seen = new Set()
  for (const { e, at } of items) {
    const off = at - usual.at
    if (Math.abs(off) < 1.5 || Math.abs(off) > 7 || seen.has(e)) continue
    seen.add(e)
    screen.say('NOT IN LINE', e, `${edge} ${off > 0 ? '+' : ''}${off.toFixed(0)} px against the others`)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mostCommon(items) {
  const times = new Map()
  for (const { at } of items) times.set(at, (times.get(at) ?? 0) + 1)
  const [most] = [...times].sort((a, b) => b[1] - a[1])
  return most && { at: most[0], times: most[1] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toHalf(px) {
  return Math.round(px * 2) / 2
}

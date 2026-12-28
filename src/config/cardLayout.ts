import { known } from './known'

// From this version, another one, or a file that somebody changed: nothing in it is certain.
export type StoredLayout = { order?: unknown; hidden?: unknown } | null | undefined

export interface SavedLayout {
  order: string[]
  hidden: string[]
}

export interface Layout<Card extends string, Part extends string = Card> {
  /** all the cards, also those that are switched off */
  order: Card[]
  hidden: Part[]
  /** the cards that are left, in order */
  shown: Card[]
  isDefault: boolean
}

interface Screen<Card, Extra> {
  /** in the order they have for somebody new */
  cards: readonly Card[]
  /** cards that stay on */
  fixed?: readonly Card[]
  /** what can be switched off and is no card: it has no place in the order */
  extras?: readonly Extra[]
  /** what somebody new does not see */
  offAtFirst?: readonly (Card | Extra)[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function layoutOf<Card extends string, Extra extends string = never>(
  { cards, fixed = [], extras = [], offAtFirst = [] }: Screen<Card, Extra>,
  stored: StoredLayout,
): Layout<Card, Card | Extra> {
  const switches = [...cards.filter((card) => !fixed.includes(card)), ...extras]
  const hidden = Array.isArray(stored?.hidden) ? known(stored.hidden, switches) : [...offAtFirst]
  const order = withNew(known(stored?.order, cards), cards)
  return {
    order,
    hidden,
    shown: order.filter((card) => !hidden.includes(card)),
    isDefault:
      order.every((card, i) => card === cards[i]) &&
      hidden.length === offAtFirst.length &&
      offAtFirst.every((part) => hidden.includes(part)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A card that came with a later version stands behind the one it follows for somebody new.
function withNew<Card>(order: Card[], cards: readonly Card[]): Card[] {
  const all = [...order]
  let before = -1
  for (const card of cards) {
    if (!all.includes(card)) all.splice(before + 1, 0, card)
    before = all.indexOf(card)
  }
  return all
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One place up or down; at the end of the list it stays.
export function moved<Card>(order: readonly Card[], card: Card, by: -1 | 1): Card[] {
  const from = order.indexOf(card)
  const to = from + by
  const rest = order.filter((other) => other !== card)
  return from < 0 || to < 0 ? [...order] : rest.toSpliced(to, 0, card)
}

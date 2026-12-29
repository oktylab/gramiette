const MARGIN = 12
const GAP = 6

interface Size {
  width: number
  height: number
}

export type Anchor = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width'>

export interface MenuPlace {
  left: number
  top: number
  transformOrigin: string
}

// Below the button when there is room, else above, and always inside the screen.
export function menuPlace(anchor: Anchor, menu: Size, screen: Size): MenuPlace {
  const isRight = anchor.left + anchor.width / 2 > screen.width / 2
  const wanted = isRight ? anchor.right - menu.width : anchor.left
  const isBelow = anchor.bottom + GAP + menu.height <= screen.height - MARGIN
  return {
    left: Math.max(MARGIN, Math.min(wanted, screen.width - menu.width - MARGIN)),
    top: isBelow ? anchor.bottom + GAP : Math.max(MARGIN, anchor.top - GAP - menu.height),
    transformOrigin: `${isBelow ? 'top' : 'bottom'} ${isRight ? 'right' : 'left'}`,
  }
}

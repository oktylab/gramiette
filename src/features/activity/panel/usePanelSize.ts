import { type RefObject, useRef } from 'react'
import { heightsIn, type PanelHeights, type PanelSize } from './heights'
import { useNeeded } from './useNeeded'
import { useScreenHeight } from './useScreenHeight'

interface PanelOnPage {
  page: RefObject<HTMLDivElement | null>
  panel: RefObject<HTMLElement | null>
  /** what stands under the content: the main button, or the room for the bar */
  bottom: RefObject<HTMLDivElement | null>
  /** px */
  screen: number
  heights: PanelHeights
}

export function usePanelSize(size: PanelSize): PanelOnPage {
  const page = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const screen = useScreenHeight(page)
  return { page, panel, bottom, screen, heights: heightsIn(screen, size, useNeeded(panel, bottom, size)) }
}

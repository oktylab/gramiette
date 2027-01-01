import { type ComponentType, createElement, use } from 'react'
import { UiPiece } from './UiPiece'
import { uiPieces } from './UiPieces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiLazy<Props extends object>(begin: () => Promise<ComponentType<Props>>): ComponentType<Props> {
  const piece = new UiPiece(begin)
  uiPieces.add(piece)
  return function UiLazy(props) {
    return createElement(use(piece.load()), props)
  }
}

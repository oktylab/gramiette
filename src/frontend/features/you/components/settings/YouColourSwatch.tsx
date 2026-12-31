import type { ReactElement } from 'react'
import type { AccentId } from '@/shared/enums/accents'
import { YOU_SWATCH_LOOK } from '@/frontend/features/you/config/youLook'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouColourSwatchProps {
  colour: AccentId
  isChosen: boolean
  beside: 'start' | 'end' | undefined
  onPick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouColourSwatch({ colour, isChosen, beside, onPick }: YouColourSwatchProps): ReactElement {
  const { t } = useApp()
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      aria-label={t(`you.accent.${colour}`)}
      data-accent={colour}
      data-beside={beside}
      className={YOU_SWATCH_LOOK}
      onClick={onPick}
    />
  )
}

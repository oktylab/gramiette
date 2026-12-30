import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { goBack } from '@/page/gestures/pages/goBack'

export interface BackButtonProps {
  label: string
  to: string
}

export function BackButton({ label, to }: BackButtonProps): ReactElement {
  return (
    <button type="button" className="iconbtn hdr-back" data-back={to} aria-label={label} onClick={() => goBack(to)}>
      <Icon name="chevronLeft" />
    </button>
  )
}

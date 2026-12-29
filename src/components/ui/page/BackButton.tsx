import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { goBack } from '@/page/gestures/pages/goBack'
import { Icon } from '@/components/ui/icon/Icon'

export interface BackButtonProps {
  label: string
  /** where Back leads when there is no history */
  to: string
}

export function BackButton({ label, to }: BackButtonProps): ReactElement {
  const router = useRouter()
  return (
    <button
      type="button"
      className="iconbtn hdr-back"
      data-back={to}
      aria-label={label}
      onClick={() => goBack(router, to)}
    >
      <Icon name="chevronLeft" />
    </button>
  )
}

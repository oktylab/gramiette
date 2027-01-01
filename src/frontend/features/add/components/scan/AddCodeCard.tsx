import { type ReactElement, useEffect, useRef } from 'react'
import { UiDigitsField, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { showKeys } from '@/frontend/services/phone/phoneScanner'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { ADD_CODE } from '@/frontend/features/add/config/add'
import type { AddLookup } from '@/frontend/features/add/hooks/useAddBarcode'
import { addBars } from '@/frontend/features/add/utils/addBars'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddCodeCardProps {
  typed: string
  state: AddLookup
  isTyping: boolean
  onChange: (digits: string) => void
  onFind: (code: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddCodeCard({ typed, state, isTyping, onChange, onFind }: AddCodeCardProps): ReactElement {
  const { t } = useApp()
  const field = useRef<HTMLInputElement>(null)
  const { short, whole, most } = ADD_CODE
  const isLooking = state.kind === 'looking'
  const read = 'code' in state ? state.code : null
  const { width, typed: ink, open } = addBars(read ?? typed, read?.length === short)
  useEffect(() => {
    if (!isTyping) return
    field.current?.focus()
    showKeys()
  }, [isTyping])
  return (
    <form
      className={uiLooks(
        'relative grid gap-10 overflow-hidden rounded-card bg-card px-20 pt-22 pb-12',
        isLooking &&
          'after:absolute after:inset-y-0 after:left-0 after:w-[40%] after:animate-scan-light after:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-card)_82%,transparent),transparent)]',
      )}
      aria-busy={isLooking}
      onSubmit={(event) => {
        event.preventDefault()
        if (typed.length >= short) onFind(typed)
      }}
    >
      <svg
        className="h-104 w-full fill-label [shape-rendering:crispEdges]"
        viewBox={`0 0 ${width} 1`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path className="opacity-16" d={open} />
        <path d={ink} />
      </svg>
      <UiDigitsField
        ref={field}
        label={t('food.typeCode')}
        value={read ?? typed}
        most={most}
        onChange={(digits) => {
          onChange(digits)
          if (digits.length === whole) onFind(digits)
        }}
      />
      {state.kind === 'idle' && typed.length >= short && typed.length < whole && (
        <UiButton look="primary">{t('food.find')}</UiButton>
      )}
    </form>
  )
}

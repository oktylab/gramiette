import { type ReactElement, type ReactNode, useState } from 'react'
import { UiRow } from '@/frontend/components/ui'
import type { AutoSpec, NumberSpec } from '@/shared/utils/defineSettings'
import { YouNumberSheet } from './YouNumberSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouNumberRowProps {
  title: string
  subtitle?: string | undefined
  text: ReactNode
  about?: string | null | undefined
  spec: NumberSpec | AutoSpec
  value: number | null
  automatic?: number | undefined
  onChange: (value: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouNumberRow({ title, subtitle, text, onChange, ...sheet }: YouNumberRowProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <UiRow title={title} subtitle={subtitle} value={text} hasChevron onClick={() => setIsOpen(true)} />
      {isOpen && (
        <YouNumberSheet
          {...sheet}
          title={title}
          onDone={(value) => {
            setIsOpen(false)
            onChange(value)
          }}
        />
      )}
    </>
  )
}

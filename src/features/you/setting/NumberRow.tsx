import { type ReactElement, useState } from 'react'
import { Row } from '@/components/ui'
import type { AutoSpec, NumberSpec } from '@/config/settings/define'
import { useApp } from '@/page/app/useApp'
import { NumberSheet } from './NumberSheet'
import { stored } from './registry'
import { useNumberText } from './useNumberText'

interface NumberRowProps {
  title: string
  /** what it does, in one line, for the sheet */
  why?: string | null | undefined
  spec: NumberSpec | AutoSpec
  /** null: the app picks it */
  value: number | null
  /** what the app picks */
  automatic: number | undefined
  onChange: (value: number | null) => void
}

// Its number, and the sheet to change it.
export function NumberRow({ title, why, spec, value, automatic, onChange }: NumberRowProps): ReactElement {
  const { t } = useApp()
  const { text } = useNumberText()
  const [isOpen, setIsOpen] = useState(false)
  const picked = automatic === undefined ? t('you.set.auto') : t('you.set.autoOf', { v: text(spec, automatic) })

  function close(chosen: number | null): void {
    setIsOpen(false)
    onChange(chosen === null ? null : stored(spec, chosen * (spec.show ?? 1)))
  }

  return (
    <>
      <Row title={title} value={value === null ? picked : text(spec, value)} chevron onClick={() => setIsOpen(true)} />
      {isOpen && <NumberSheet title={title} why={why} spec={spec} value={value} automatic={automatic} onDone={close} />}
    </>
  )
}

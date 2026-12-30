'use client'
import { type ReactElement, type ReactNode, useState } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { RowText } from '@/components/ui/row/RowText'

interface FoldProps {
  title: ReactNode
  value?: ReactNode
  open?: boolean
  isInCard?: boolean
  children: ReactNode
}

export function Fold({ title, value = null, open = false, isInCard = false, children }: FoldProps): ReactElement {
  const [isOpen, setIsOpen] = useState(open)
  return (
    <section className={isInCard ? undefined : 'sect-b'}>
      <button type="button" className="lrow tap" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span className="lrow-b">
          <RowText title={title} />
          {value !== null && <span className="lrow-v">{value}</span>}
        </span>
        <span className={`lrow-c transition-transform duration-(--med) ease-(--ease) ${isOpen ? 'rotate-180' : ''}`}>
          <Icon name="chevronDown" />
        </span>
      </button>
      <div
        className="grid transition-[grid-template-rows,visibility] duration-(--med) ease-(--ease)"
        style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', visibility: isOpen ? 'visible' : 'hidden' }}
        inert={!isOpen}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </section>
  )
}

'use client'
import { type ReactElement, useState } from 'react'
import { Icon } from '@/components/ui/icon/Icon'
import { InfoSheet, type InfoSheetProps } from './InfoSheet'

export function Info(props: InfoSheetProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="info-b"
        aria-label={props.title}
        onClick={(event) => {
          event.stopPropagation()
          setIsOpen(true)
        }}
      >
        <Icon name="info" />
      </button>
      {isOpen && <InfoSheet {...props} onClose={() => setIsOpen(false)} />}
    </>
  )
}

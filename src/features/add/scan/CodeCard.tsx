'use client'
import { type ReactElement, useEffect, useRef } from 'react'
import { useApp } from '@/page/app/useApp'
import { showKeys } from '@/page/native/device'
import { barsOf } from './bars'
import type { Lookup } from './useScan'

const WHOLE = 13

const MOST = 14

const LEAST = 8

interface CodeCardProps {
  typed: string
  state: Lookup
  isTyping: boolean
  onType: (digits: string) => void
  onFind: (code: string) => void
}

export function CodeCard({ typed, state, isTyping, onType, onFind }: CodeCardProps): ReactElement {
  const { t } = useApp()
  const field = useRef<HTMLInputElement>(null)
  const read = 'code' in state ? state.code : null
  const { width, typed: ink, open } = barsOf(read ?? typed, read?.length === LEAST)
  useEffect(() => {
    if (!isTyping) return
    field.current?.focus()
    showKeys()
  }, [isTyping])
  return (
    <form
      className={state.kind === 'looking' ? 'code busy' : 'code'}
      aria-busy={state.kind === 'looking'}
      onSubmit={(event) => {
        event.preventDefault()
        if (typed.length >= LEAST) onFind(typed)
      }}
    >
      <svg viewBox={`0 0 ${width} 1`} preserveAspectRatio="none" aria-hidden="true">
        <path className="code-open" d={open} />
        <path d={ink} />
      </svg>
      <input
        ref={field}
        inputMode="numeric"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={t('food.typeCode')}
        placeholder={t('food.typeCode')}
        value={read ?? typed}
        onChange={({ target }) => {
          const digits = target.value.replace(/\D/g, '').slice(0, MOST)
          onType(digits)
          if (digits.length === WHOLE) onFind(digits)
        }}
      />
      {state.kind === 'idle' && typed.length >= LEAST && typed.length < WHOLE && (
        <button className="btn primary">{t('food.find')}</button>
      )}
    </form>
  )
}

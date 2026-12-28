'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

interface CodeFormProps {
  code: string
  onChange: (code: string) => void
  isBusy: boolean
  onFind: () => void
}

export function CodeForm({ code, onChange, isBusy, onFind }: CodeFormProps): ReactElement {
  const { t } = useApp()
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onFind()
      }}
    >
      <input
        className="field num"
        inputMode="numeric"
        autoComplete="off"
        placeholder={t('food.typeCode')}
        aria-label={t('food.typeCode')}
        value={code}
        onChange={({ target }) => onChange(target.value.replace(/[^\d\s]/g, ''))}
      />
      {code.trim() && (
        <button className="btn !w-auto flex-none" disabled={isBusy}>
          {t('food.find')}
        </button>
      )}
    </form>
  )
}

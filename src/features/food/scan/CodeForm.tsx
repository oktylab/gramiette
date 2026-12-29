'use client'
import type { ReactElement } from 'react'
import { TextField } from '@/components/ui'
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
      <TextField
        inputMode="numeric"
        label={t('food.typeCode')}
        value={code}
        onChange={(text) => onChange(text.replace(/[^\d\s]/g, ''))}
      />
      {code.trim() && (
        <button className="btn !w-auto flex-none" disabled={isBusy}>
          {t('food.find')}
        </button>
      )}
    </form>
  )
}

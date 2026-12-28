'use client'
import { type ReactElement, useState } from 'react'
import { FormFoot, Header } from '@/components/ui'
import type { Compound } from '@/contracts/supplements'
import { LIST } from '@/features/supplements/listAddress'
import { useApp } from '@/page/app/useApp'
import type { Label, LabelRow } from './label'
import { LabelDetails } from './LabelDetails'
import { labelInput } from './labelInput'
import { LabelLines } from './LabelLines'
import { LabelRowSheet } from './LabelRowSheet'
import { NameFields } from './NameFields'
import { ServingRows } from './ServingRows'
import { useLabel } from './useLabel'
import { useSaveLabel } from './useSaveLabel'

interface LabelEditorProps {
  /** null for a new one */
  id: string | null
  start: Label
  compounds: Compound[]
}

export function LabelEditor({ id, start, compounds }: LabelEditorProps): ReactElement {
  const { t } = useApp()
  const { label, set, keepRow, dropRow } = useLabel(start)
  const { isBusy, save } = useSaveLabel(id)
  const [open, setOpen] = useState<LabelRow | null>(null)
  const { name, quantity } = label
  const leave = (then: (row: LabelRow) => void): void => {
    setOpen(null)
    if (open) then(open)
  }
  return (
    <>
      <Header
        title={t(id ? 'supplements.editLabel' : 'supplements.fromLabel')}
        back={{ label: t('common.back'), to: LIST }}
      />
      <div className="cols even">
        <NameFields label={label} onChange={set} />
        <div className="col">
          <ServingRows label={label} onChange={set} />
          <LabelLines rows={label.rows} compounds={compounds} onOpen={setOpen} onDrop={dropRow} />
          <LabelDetails label={label} onChange={set} isOpen={!!id} />
        </div>
        <FormFoot>
          <button
            type="button"
            className="btn primary"
            disabled={isBusy || !name.trim() || !quantity}
            onClick={() => quantity && void save(labelInput(label, quantity))}
          >
            {t('common.save')}
          </button>
        </FormFoot>
      </div>
      {open && (
        <LabelRowSheet
          row={open}
          compounds={compounds}
          onChange={setOpen}
          onClose={() => leave(keepRow)}
          onRemove={() => leave(dropRow)}
        />
      )}
    </>
  )
}

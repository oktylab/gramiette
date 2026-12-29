'use client'
import { type ReactElement, useState } from 'react'
import { titleOf } from '@/components/activity'
import { SheetFoot, TextField } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import { activities, type ActivityLine } from '@/contracts/activities'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'

export interface RenameFormProps {
  item: ActivityLine
  onClose: () => void
}

// Emptied, it has the name again that the app gives it.
export function RenameForm({ item, onClose }: RenameFormProps): ReactElement {
  const { t } = useApp()
  const { saving, save } = useSave()
  const [name, setName] = useState(item.name ?? '')
  const store = (): Promise<void> =>
    save(async () => {
      await ask(activities.change, { params: { id: item.id }, body: { name: name.trim() || null } })
      invalidate(activities)
      onClose()
    })
  return (
    <div className="grid gap-4">
      <TextField
        label={t('act.name')}
        value={name}
        onChange={setName}
        placeholder={titleOf({ ...item, name: null }, t)}
        maxLength={ACTIVITY_LIMITS.nameLength}
        autoFocus
      />
      <SheetFoot label={t('common.save')} isOff={saving} onGo={store} />
    </div>
  )
}

import { useState } from 'react'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'

export interface Saving {
  saving: boolean
  save: (work: () => Promise<void>) => Promise<void>
}

export function useSave(): Saving {
  const { t } = useApp()
  const [saving, setSaving] = useState(false)

  async function save(work: () => Promise<void>): Promise<void> {
    setSaving(true)
    try {
      await work()
    } catch (error) {
      toast(errorText(error, t), { bad: true })
    } finally {
      setSaving(false)
    }
  }

  return { saving, save }
}

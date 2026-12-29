import { type ReactElement, useState } from 'react'
import { Sheet, TextField } from '@/components/ui'
import { profile } from '@/contracts/profile'
import { ask } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { tileStore } from '@/page/map/tiles/tileStore'
import { forgetPhone } from '@/page/native/phoneJobs'

// Nothing brings this back, so a word has to be typed.
export function EraseSheet({ onClose }: { onClose: () => void }): ReactElement {
  const { t } = useApp()
  const { saving, save } = useSave()
  const [typed, setTyped] = useState('')
  const word = t('you.erase.word')
  const hint = t('you.erase.type', { word })

  async function erase(): Promise<void> {
    await ask(profile.erase, {})
    // automatic backups of an empty app would push the good ones out of the folder
    await forgetPhone().catch(() => null)
    await tileStore.forget().catch(() => null)
    await offlineMaps.forget().catch(() => null)
    window.location.replace('/')
  }

  return (
    <Sheet open onClose={onClose} title={t('you.erase')}>
      <p className="mb-4 text-label-2">{t('you.erase.ask')}</p>
      <TextField autoCapitalize="characters" label={hint} value={typed} onChange={setTyped} />
      <button
        type="button"
        className="btn danger mt-4"
        disabled={saving || typed.trim().toUpperCase() !== word}
        onClick={() => void save(erase)}
      >
        {t('you.erase')}
      </button>
    </Sheet>
  )
}

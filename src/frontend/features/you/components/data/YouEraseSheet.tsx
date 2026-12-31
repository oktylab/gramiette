import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiSheet, UiTextField, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import { forgetPhone } from '@/frontend/services/phone/phoneJobs'
import { profileMutations } from '@/frontend/queries/profileMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouEraseSheetProps { onClose: () => void }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouEraseSheet({ onClose }: YouEraseSheetProps): ReactElement {
  const { t } = useApp()
  const [typed, setTyped] = useState('')
  const word = t('you.erase.word')
  const hint = t('you.erase.type', { word })

  const { mutate: erase, isPending } = useMutation({
    ...profileMutations.remove(),
    onSuccess: async () => {
      await forgetPhone().catch(() => null)
      await mapTileStore.forget().catch(() => null)
      await mapOffline.forget().catch(() => null)
      window.location.replace('/')
    },
  })

  return (
    <UiSheet isOpen onClose={onClose} title={t('you.erase')}>
      <p className="mb-16 text-label-2">{t('you.erase.ask')}</p>
      <UiTextField autoCapitalize="characters" label={hint} value={typed} onChange={setTyped} />
      <UiButton
        look="danger"
        space={4}
        isOff={isPending || typed.trim().toUpperCase() !== word}
        onClick={() => erase()}
      >
        {t('you.erase')}
      </UiButton>
    </UiSheet>
  )
}

import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiSheet, UiTextField, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { logPlacesHere } from '@/frontend/services/log/logPlacesHere'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapTileStore } from '@/frontend/services/map/tiles/MapTileStore'
import { phoneScale } from '@/frontend/services/phone/PhoneScale'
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
      phoneScale.disable()
      await mapTileStore.forget().catch(() => null)
      await mapOffline.forget().catch(() => null)
      await logPlacesHere()
        .then((logs) => logs.forget())
        .catch(() => null)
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

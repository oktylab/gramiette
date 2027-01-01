import type { ReactElement } from 'react'
import { UiAppLogo, UiSheet, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YOU_IMPORT_APPS } from '@/frontend/features/you/config/youImport'
import { useYouImport } from '@/frontend/features/you/hooks/useYouImport'
import { YouFoundList } from './YouFoundList'
import { YouImportAppRow } from './YouImportAppRow'
import { YouImportWaiting } from './YouImportWaiting'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouImportSheetProps {
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouImportSheet({ onClose }: YouImportSheetProps): ReactElement {
  const { t } = useApp()
  const { stage, read, back, pick, add } = useYouImport(onClose)
  if (stage.is === 'apps')
    return (
      <UiSheet isOpen onClose={onClose} title={t('you.import')}>
        <UiPanel>
          {YOU_IMPORT_APPS.map(({ app, brings, types }) => (
            <YouImportAppRow
              key={app}
              app={app}
              brings={t(brings)}
              types={types}
              onFile={(file) => void read(app, file)}
            />
          ))}
        </UiPanel>
      </UiSheet>
    )
  return (
    <UiSheet
      isOpen
      size="full"
      onClose={onClose}
      onBack={stage.is === 'adding' ? undefined : back}
      title={<UiAppLogo hasName app={stage.app} />}
    >
      {stage.is === 'found' ? (
        <YouFoundList items={stage.items} picked={stage.picked} onPick={pick} onAdd={() => void add()} />
      ) : (
        <YouImportWaiting stage={stage} />
      )}
    </UiSheet>
  )
}

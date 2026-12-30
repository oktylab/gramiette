import type { ReactElement } from 'react'
import { AppLogo, Sheet } from '@/components/ui'
import { IMPORT_APP_NAMES } from '@/config/importApps'
import { useApp } from '@/page/app/useApp'
import { FoundList } from './FoundList'
import { SourceRow } from './SourceRow'
import { SOURCES } from './sources/sources'
import { useImport } from './useImport'
import { Waiting } from './Waiting'

// From which app, then its file, then what is in it. It is high from the moment the file is chosen, so nothing jumps.
export function ImportSheet({ onClose }: { onClose: () => void }): ReactElement {
  const { t } = useApp()
  const { stage, read, back, pick, add } = useImport(onClose)
  if (stage.is === 'apps')
    return (
      <Sheet open onClose={onClose} title={t('you.import')}>
        <div className="sect-b">
          {SOURCES.map((source) => (
            <SourceRow key={source.app} source={source} onFile={(file) => void read(source, file)} />
          ))}
        </div>
      </Sheet>
    )
  return (
    <Sheet
      open
      full
      onClose={onClose}
      onBack={stage.is === 'adding' ? undefined : back}
      title={
        <span className="signed">
          <AppLogo app={stage.source.app} />
          {IMPORT_APP_NAMES[stage.source.app]}
        </span>
      }
    >
      {stage.is === 'found' ? (
        <FoundList items={stage.items} picked={stage.picked} onPick={pick} onAdd={() => void add()} />
      ) : (
        <Waiting stage={stage} />
      )}
    </Sheet>
  )
}

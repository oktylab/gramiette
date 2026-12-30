import { type ReactElement, useState } from 'react'
import { AppLogo, Sheet } from '@/components/ui'
import { IMPORT_APP_NAMES } from '@/config/importApps'
import { makeChange } from '@/page/api/makeChange'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { addItems, newIn } from './foundItem'
import { FoundList } from './FoundList'
import { SourceRow } from './SourceRow'
import { type Source, SOURCES, type Stage } from './sources'
import { Waiting } from './Waiting'

const APPS: Stage = { is: 'apps' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface Import {
  stage: Stage
  read: (source: Source, file: File) => Promise<void>
  back: () => void
  pick: (ids: string[]) => void
  add: () => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useImport(onClose: () => void): Import {
  const { t, fmt } = useApp()
  const [stage, setStage] = useState<Stage>(APPS)

  async function read(source: Source, file: File): Promise<void> {
    const reading: Stage = { is: 'reading', source, file: file.name }
    setStage(reading)
    const items = await source.read(file).catch(() => null)
    if (!items) toast(t('you.import.wrong.error', { name: IMPORT_APP_NAMES[source.app] }), { bad: true })
    const next: Stage = items ? { is: 'found', source, items, picked: newIn(items) } : APPS
    setStage((now) => (now === reading ? next : now))
  }

  async function add(): Promise<void> {
    if (stage.is !== 'found') return
    const { source, items, picked } = stage
    setStage({ is: 'adding', source, count: picked.size })
    const isDone = await makeChange(
      {
        changed: source.changed,
        work: () => addItems(items.filter(({ id }) => picked.has(id))),
        done: t('you.import.done', { n: fmt.num(picked.size) }),
        undo: (undo) => undo(),
      },
      t,
    )
    if (isDone) onClose()
    else setStage(stage)
  }

  return {
    stage,
    read,
    back: () => setStage(APPS),
    pick: (ids) => stage.is === 'found' && setStage({ ...stage, picked: new Set(ids) }),
    add,
  }
}

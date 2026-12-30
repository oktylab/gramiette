import { useState } from 'react'
import { IMPORT_APP_NAMES } from '@/config/importApps'
import { makeChange } from '@/page/api/makeChange'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { addItems } from './addItems'
import type { Source } from './sources/Source'
import { newIn } from './newIn'
import { APPS, type Stage } from './useImport.const'

interface Import {
  stage: Stage
  read: (source: Source, file: File) => Promise<void>
  /** to the apps; what is still being read then is forgotten */
  back: () => void
  pick: (ids: string[]) => void
  add: () => Promise<void>
}

// From which app, its file, what of it, and in with it: the same way for every app.
export function useImport(onClose: () => void): Import {
  const { t, fmt } = useApp()
  const [stage, setStage] = useState<Stage>(APPS)

  async function read(source: Source, file: File): Promise<void> {
    const reading: Stage = { is: 'reading', source, file: file.name }
    setStage(reading)
    const items = await source.read(file).catch(() => null)
    if (!items) toast(t('you.import.wrong.error', { name: IMPORT_APP_NAMES[source.app] }), { bad: true })
    const next: Stage = items ? { is: 'found', source, items, picked: newIn(items) } : APPS
    // somebody who went back meanwhile stays there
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

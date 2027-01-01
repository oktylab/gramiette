import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { LOOK_APP_NAMES } from '@/frontend/config/look/lookAppNames'
import type { ImportApp } from '@/shared/enums/activity'
import { addItems, type YouFoundItem, newIn } from '@/frontend/features/you/services/youFoundItem'
import { youImport } from '@/frontend/features/you/services/youImport'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type YouImportStage =
  | { is: 'apps' }
  | { is: 'reading'; app: ImportApp; file: string }
  | { is: 'adding'; app: ImportApp; count: number }
  | { is: 'found'; app: ImportApp; items: YouFoundItem[]; picked: ReadonlySet<string> }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouImport {
  stage: YouImportStage
  read: (app: ImportApp, file: File) => Promise<void>
  back: () => void
  pick: (ids: string[]) => void
  add: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouImport(onClose: () => void): YouImport {
  const { t, fmt } = useApp()
  const [stage, setStage] = useState<YouImportStage>({ is: 'apps' })

  async function read(app: ImportApp, file: File): Promise<void> {
    const reading: YouImportStage = { is: 'reading', app, file: file.name }
    setStage(reading)
    const items = await youImport(app, file).catch(() => null)
    if (!items) noticeToasts.show(t('you.import.wrong.error', { name: LOOK_APP_NAMES[app] }), { bad: true })
    const next: YouImportStage = items ? { is: 'found', app, items, picked: newIn(items) } : { is: 'apps' }
    setStage((now) => (now === reading ? next : now))
  }

  const meta = { invalidates: QUERY_OUTDATES.activities }
  const { mutate: takeBack } = useMutation({ meta, mutationFn: (undo: () => Promise<void>) => undo() })
  const { mutate } = useMutation({
    meta,
    mutationFn: addItems,
    onSuccess: (undo, { length }) => {
      const action = noticeUndo(t, () => takeBack(undo))
      noticeToasts.show(t('you.import.done', { n: fmt.num(length) }), { action })
      onClose()
    },
  })

  function add(): void {
    if (stage.is !== 'found') return
    const { app, items, picked } = stage
    setStage({ is: 'adding', app, count: picked.size })
    mutate(
      items.filter(({ id }) => picked.has(id)),
      { onError: () => setStage(stage) },
    )
  }

  return {
    stage,
    read,
    back: () => setStage({ is: 'apps' }),
    pick: (ids) => stage.is === 'found' && setStage({ ...stage, picked: new Set(ids) }),
    add,
  }
}

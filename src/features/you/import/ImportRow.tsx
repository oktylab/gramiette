import type { ReactElement } from 'react'
import { Item, Row, RunningRow } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useFileJob } from '@/page/native/files/useFileJob'

export function ImportRow({ onOpen }: { onOpen: () => void }): ReactElement {
  const { t } = useApp()
  const job = useFileJob()
  return (
    <Item id="import">
      {job?.kind === 'import' ? (
        <RunningRow title={t('you.import.running')} done={job.done} />
      ) : (
        <Row title={t('you.import')} chevron onClick={() => job ?? onOpen()} />
      )}
    </Item>
  )
}

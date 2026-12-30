import type { ReactElement } from 'react'
import { MovingMark } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useFileJob } from '@/page/native/files/useFileJob'
import type { Stage } from './sources'

export function Waiting({ stage }: { stage: Extract<Stage, { is: 'reading' | 'adding' }> }): ReactElement {
  const { t, fmt } = useApp()
  const done = useFileJob()?.done ?? 0
  return (
    <div className="found-wait">
      {stage.is === 'reading' ? (
        <MovingMark says={t('you.import.reading')} what={stage.file} />
      ) : (
        <MovingMark
          says={t('you.import.running')}
          what={t('you.import.count', { n: fmt.num(Math.round(done * stage.count)), of: fmt.num(stage.count) })}
        />
      )}
    </div>
  )
}

import type { ReactElement } from 'react'
import { UiMovingMark } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneFileJob } from '@/frontend/hooks/phone/usePhoneFileJob'
import type { YouImportStage } from '@/frontend/features/you/hooks/useYouImport'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouWaitingProps {
  stage: Extract<YouImportStage, { is: 'reading' | 'adding' }>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouWaiting({ stage }: YouWaitingProps): ReactElement {
  const { t, fmt } = useApp()
  const done = usePhoneFileJob()?.done ?? 0
  return (
    <div className="grid min-h-[60dvh] grid-cols-1 place-items-center">
      {stage.is === 'reading' ? (
        <UiMovingMark says={t('you.import.reading')} what={stage.file} />
      ) : (
        <UiMovingMark
          says={t('you.import.running')}
          what={t('you.import.count', { n: fmt.num(Math.round(done * stage.count)), of: fmt.num(stage.count) })}
        />
      )}
    </div>
  )
}

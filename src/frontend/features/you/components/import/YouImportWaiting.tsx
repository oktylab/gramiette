import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneFileJob } from '@/frontend/hooks/phone/usePhoneFileJob'
import { ExportWaiting } from '@/frontend/components/export/ExportWaiting'
import type { YouImportStage } from '@/frontend/features/you/hooks/useYouImport'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouImportWaitingProps {
  stage: Extract<YouImportStage, { is: 'reading' | 'adding' }>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouImportWaiting({ stage }: YouImportWaitingProps): ReactElement {
  const { t, fmt } = useApp()
  const done = usePhoneFileJob()?.done ?? 0
  if (stage.is === 'reading') return <ExportWaiting says={t('you.import.reading')} what={stage.file} />
  const count = { n: fmt.num(Math.round(done * stage.count)), of: fmt.num(stage.count) }
  return <ExportWaiting says={t('you.import.running')} what={t('you.count', count)} />
}

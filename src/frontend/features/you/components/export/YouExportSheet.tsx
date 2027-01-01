import type { ReactElement } from 'react'
import { UiSheet, UiWaiting } from '@/frontend/components/ui'
import { useYouExport } from '@/frontend/features/you/hooks/useYouExport'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { YouExportChoice } from '@/frontend/features/you/schemas/youExport'
import { YouLogsChoice } from '@/frontend/features/you/components/logs/YouLogsChoice'
import { YouExportActivities } from './YouExportActivities'
import { YouExportDays } from './YouExportDays'
import { YouExportKinds } from './YouExportKinds'
import { YouExportMade } from './YouExportMade'
import { YouExportMaking } from './YouExportMaking'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportSheetProps {
  begin: YouExportChoice
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportSheet({ begin, onClose }: YouExportSheetProps): ReactElement {
  const { t } = useApp()
  const { stage, choose, make, back, close } = useYouExport(begin, onClose)
  if (stage.is === 'kinds')
    return (
      <UiSheet isOpen onClose={close} title={t('you.export')}>
        <YouExportKinds onPick={choose} onMake={make} />
      </UiSheet>
    )
  const about = 'wanted' in stage ? stage.wanted : stage
  const title = t(about.is === 'logs' ? 'you.logs' : `you.export.${about.is === 'table' ? about.kind : about.is}`)
  const isLow = stage.is === 'table' || stage.is === 'logs'
  return (
    <UiSheet
      isOpen
      size={isLow ? 'plain' : 'full'}
      onClose={close}
      onBack={stage.is === 'logs' ? undefined : back}
      title={title}
    >
      <div
        className={
          isLow ? 'bg-inherit' : 'flex min-h-[calc(100%-81px)] flex-col gap-16 bg-inherit *:data-sheet-foot:mt-auto'
        }
      >
        {stage.is === 'activities' && (
          <UiWaiting hasFields>
            <YouExportActivities picked={stage.picked} onPick={choose} onMake={make} />
          </UiWaiting>
        )}
        {stage.is === 'table' && (
          <UiWaiting hasFields>
            <YouExportDays kind={stage.kind} days={stage.days} onPick={choose} onMake={make} />
          </UiWaiting>
        )}
        {stage.is === 'logs' && <YouLogsChoice span={stage.span} onPick={choose} onMake={make} />}
        {stage.is === 'making' && <YouExportMaking wanted={stage.wanted} done={stage.done} />}
        {stage.is === 'made' && <YouExportMade file={stage.file} onSaved={close} />}
      </div>
    </UiSheet>
  )
}

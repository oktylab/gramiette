import { useState } from 'react'
import type { YouExportChoice, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { youExportFile } from '@/frontend/features/you/services/youExportFile'
import { type ExportWork, useExport } from '@/frontend/hooks/export/useExport'
import { useExportActivities } from '@/frontend/hooks/export/useExportActivities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExport {
  stage: YouExportChoice | ExportWork<YouExportWanted>
  choose: (choice: YouExportChoice) => void
  make: (wanted: YouExportWanted) => void
  back: () => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouExport(begin: YouExportChoice, onClose: () => void): YouExport {
  const [choice, setChoice] = useState(begin)
  const ofActivities = useExportActivities()
  const { work, make, drop } = useExport<YouExportWanted>(({ wanted, ...call }) =>
    wanted.is === 'activities' ? ofActivities({ wanted: wanted.picked, ...call }) : youExportFile({ wanted, ...call }),
  )

  return {
    stage: work ?? choice,
    choose: setChoice,
    make,
    back: () => (work ? drop() : setChoice(begin)),
    close: () => {
      drop()
      onClose()
    },
  }
}

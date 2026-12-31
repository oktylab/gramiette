import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import type { ActivityTileName } from '@/frontend/features/activity/schemas/activityEditing'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { ActivityEditGap } from './ActivityEditGap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditTileLengthProps {
  of: ActivityTileName
  lasted: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditTileLength({ of, lasted }: ActivityEditTileLengthProps): ReactElement {
  if (of === 'unsure' || of === 'lost')
    return (
      <>
        <ActivityEditGap isLost={of === 'lost'} />
        <span className="@max-[4.5rem]:hidden">{lasted}</span>
        <ActivityEditGap isLost={of === 'lost'} isSecond />
      </>
    )
  if (of === 'pause')
    return (
      <>
        <UiIcon name="pause" />
        <span className="@max-[4.5rem]:hidden">{lasted}</span>
      </>
    )
  const look = lasted.length > 4 ? '@max-[2.75rem]:hidden' : '@max-[1.8rem]:hidden'
  return <span className={uiLooks(look, of === 'cut' && 'line-through')}>{lasted}</span>
}

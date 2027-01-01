import type { ReactElement } from 'react'
import { UiSheetFoot } from '@/frontend/components/ui'
import { YouPickList } from '@/frontend/features/you/components/data/YouPickList'
import type { YouFoundItem } from '@/frontend/features/you/services/youFoundItem'
import { useApp } from '@/frontend/hooks/app/useApp'
import { durationText } from '@/frontend/utils/activity/activityText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouFoundListProps {
  items: YouFoundItem[]
  picked: ReadonlySet<string>
  onPick: (ids: string[]) => void
  onAdd: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouFoundList({ items, picked, onPick, onAdd }: YouFoundListProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <>
      <YouPickList
        items={items.map(({ id, is, looks }) => ({
          id,
          looks,
          more: is === 'new' ? durationText(looks.seconds, t) : t(`you.import.${is}`),
          isOff: is !== 'new',
        }))}
        picked={picked}
        onPick={onPick}
      />
      {items.some(({ is }) => is === 'new') && (
        <UiSheetFoot
          label={picked.size ? t('you.import.go', { n: fmt.num(picked.size) }) : t('you.import')}
          isOff={!picked.size}
          onGo={onAdd}
        />
      )}
    </>
  )
}

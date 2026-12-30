import type { ReactElement } from 'react'
import { Icon, RowText, SwipeRow } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { resultText } from './resultText'
import { SmallPicture } from './SmallPicture'
import { titleOf } from './titleOf'
import { useRemoveActivity } from './useRemoveActivity'
import { useWay } from './useWay'

interface ActivityRowProps {
  item: ActivityLine
  about: string
  onOpen: () => void
}

// One activity in a list: its picture, its name, and the number that says how much.
export function ActivityRow({ item, about, onOpen }: ActivityRowProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const remove = useRemoveActivity()
  return (
    <SwipeRow onDelete={() => void remove(item)} deleteLabel={t('common.delete')}>
      <button type="button" className="act-row" onClick={onOpen}>
        <SmallPicture item={item} />
        <RowText title={titleOf(item, t)} subtitle={about} />
        <b className="num">{resultText(item, way)}</b>
        <Icon name="chevronRight" />
      </button>
    </SwipeRow>
  )
}

import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { UiChoice, UiSheet } from '@/frontend/components/ui'
import type { MapFineKey, MapFineSubject } from '@/frontend/config/map/mapFine'
import { useActivityMapTheme } from '@/frontend/features/activity/hooks/map/useActivityMapTheme'
import { activitySayHeight } from '@/frontend/features/activity/services/activitySayHeight'
import { useApp } from '@/frontend/hooks/app/useApp'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { ActivityFineRow } from './ActivityFineRow'
import { groupsIn, subjectsIn } from '@/frontend/features/activity/utils/view/activityFineRows'
import { shrinkAround } from '@/frontend/features/activity/services/activityShrinkAround'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UI_LENS_LOOKS } from '@/frontend/config/ui/uiSheetLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityFineSheetProps {
  onBack: () => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityFineSheet({ onBack, onClose }: ActivityFineSheetProps): ReactElement {
  const { t } = useApp()
  const choices = useAppStoredValue(storageValues.map)
  const theme = useActivityMapTheme(choices.ink)
  const subjects = subjectsIn(choices)
  const [subject, setSubject] = useState<MapFineSubject>('way')
  const [held, setHeld] = useState<MapFineKey | null>(null)
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[data-held]')
    if (held && row && list.current) shrinkAround(list.current, row)
  }, [held])
  const lens = held ? 'away' : 'rest'

  return (
    <UiSheet
      isOpen
      onClose={onClose}
      onBack={onBack}
      title={t('activity.map.fine')}
      isBeside
      look={held ? 'held' : 'fine'}
    >
      <div ref={activitySayHeight} data-tunes="fine">
        <div className={UI_LENS_LOOKS[lens]} data-shrinks="">
          <UiChoice
            label={t('activity.map.fine')}
            options={uiChoices(
              subjects.map((value) => ({ value, label: t(`activity.map.fine.tab.${value}`) })),
              subject,
              setSubject,
            )}
          />
        </div>
        <div
          key={subject}
          ref={list}
          className="@container -mx-bleed mt-6 -mb-(--end) no-scrollbar h-[clamp(220px,40dvh,360px)] overflow-x-clip overflow-y-auto overscroll-contain px-bleed pb-(--end)"
        >
          {groupsIn(subject, choices).map(({ group, keys }) => (
            <section key={group}>
              <h3 className={uiLooks('pt-18 pb-4 text-14 font-600 text-label-2', UI_LENS_LOOKS[lens])} data-shrinks="">
                {t(`activity.map.fine.group.${group}`)}
              </h3>
              {keys.map((key) => (
                <ActivityFineRow
                  key={key}
                  of={key}
                  theme={theme}
                  held={held}
                  onHold={() => setHeld(key)}
                  onRest={() => setHeld((now) => (now === key ? null : now))}
                />
              ))}
            </section>
          ))}
        </div>
      </div>
    </UiSheet>
  )
}

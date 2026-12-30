import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { Segmented, Sheet } from '@/components/ui'
import type { FineKey, FineSubject } from '@/config/mapFine'
import { useMapTheme } from '@/features/activity/line/useMapTheme'
import { sayHeight } from '@/features/activity/panel/sayHeight'
import { useApp } from '@/page/app/useApp'
import { mapChoices } from '@/page/atlas/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { FineRow } from './FineRow'
import { groupsIn, subjectsIn } from './fineRows'
import { shrinkAround } from './shrinkAround'

interface FineSheetProps {
  onBack: () => void
  onClose: () => void
}

export function FineSheet({ onBack, onClose }: FineSheetProps): ReactElement {
  const { t } = useApp()
  const choices = useStoredValue(mapChoices)
  const theme = useMapTheme(choices.ink)
  const subjects = subjectsIn(choices)
  const [subject, setSubject] = useState<FineSubject>('way')
  const [held, setHeld] = useState<FineKey | null>(null)
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('.is-held')
    if (held && row && list.current) shrinkAround(list.current, row)
  }, [held])
  return (
    <Sheet open onClose={onClose} onBack={onBack} title={t('act.map.fine')} isBeside>
      <div ref={sayHeight} className="act-tune fine">
        <Segmented
          label={t('act.map.fine')}
          value={subject}
          options={subjects.map((value) => ({ value, label: t(`act.map.fine.tab.${value}`) }))}
          onChange={setSubject}
        />
        <div key={subject} ref={list} className="fine-list">
          {groupsIn(subject, choices).map(({ group, keys }) => (
            <section key={group}>
              <h4>{t(`act.map.fine.group.${group}`)}</h4>
              {keys.map((key) => (
                <FineRow
                  key={key}
                  of={key}
                  theme={theme}
                  isHeld={held === key}
                  onHold={() => setHeld(key)}
                  onRest={() => setHeld((now) => (now === key ? null : now))}
                />
              ))}
            </section>
          ))}
        </div>
      </div>
    </Sheet>
  )
}

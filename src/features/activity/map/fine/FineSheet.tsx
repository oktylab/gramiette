import { type KeyboardEvent, type ReactElement, useState } from 'react'
import { Icon, IconButton, Ruler, Sheet } from '@/components/ui'
import { type FineAmount, type FineGroup, type FineKey, MAP_FINE } from '@/config/mapFine'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { mapChoices } from '@/page/map/choices'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { FineNames } from './FineNames'
import { GROUP_ICONS, KEYS } from './FineSheet.const'
import { groupsIn, keysIn } from './fineShown'
import { fineText } from './fineText'
import { sayHeight } from './sayHeight'

interface FineSheetProps {
  onBack: () => void
  onClose: () => void
}

// Everything about the map that can be tuned, one amount at a time. Down one line in the middle stand the number, the
// needle and the name, so there is one place to look at. Nothing scrolls up or down: a finger that goes down can only
// mean the sheet.
export function FineSheet({ onBack, onClose }: FineSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const choices = useStoredValue(mapChoices)
  const fine = useStoredValue(fineMap)
  const groups = groupsIn(choices)
  const [wanted, setWanted] = useState<FineGroup>('way')
  const [wantedKey, setWantedKey] = useState<FineKey | null>(null)
  const group = groups.find((one) => one === wanted) ?? 'way'
  const keys = keysIn(group, choices)
  const key = keys.find((one) => one === wantedKey) ?? keys[0] ?? 'wayWidth'
  const about: FineAmount = MAP_FINE[key]
  const [value, title] = [fine[key], t(`act.map.fine.${key}`)]
  const say = (at: number): string => fineText(about, at, fmt, t)
  const change = (next: number): void => fineMap.change({ [key]: next })
  function onKey(event: KeyboardEvent): void {
    const way = KEYS[event.key]
    if (way) change(Number(clamp(value + way * about.step, about.min, about.max).toFixed(3)))
  }
  const undo = value !== about.first && (
    <IconButton icon="undo" label={`${t('act.map.fine.back')}, ${title}`} onClick={() => change(about.first)} />
  )
  return (
    <Sheet
      open
      onClose={onClose}
      onBack={onBack}
      title={<output className="num">{say(value)}</output>}
      action={undo}
      isBeside
    >
      <div ref={sayHeight} className="act-tune fine">
        <div
          key={key}
          role="slider"
          tabIndex={0}
          aria-label={title}
          aria-valuemin={about.min}
          aria-valuemax={about.max}
          aria-valuenow={value}
          aria-valuetext={say(value)}
          onKeyDown={onKey}
        >
          <Ruler value={value} min={about.min} max={about.max} step={about.step} show={() => ''} onChange={change} />
        </div>
        <FineNames key={group} keys={keys} chosen={key} onChoose={setWantedKey} />
        <div
          className="fine-groups"
          style={{ '--many': Math.ceil(groups.length / 2) }}
          role="group"
          aria-label={t('act.map.fine')}
        >
          {groups.map((one) => (
            <button key={one} type="button" aria-pressed={one === group} onClick={() => setWanted(one)}>
              <Icon name={GROUP_ICONS[one]} fill={one === group} />
              {t(`act.map.fine.${one}`)}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  )
}

'use client'
import type { ReactElement } from 'react'
import { titleOf, useWay } from '@/components/activity'
import { Info } from '@/components/ui'
import type { Activity, ActivityLine } from '@/contracts/activities'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { KilometreRows } from '@/features/activity/route/KilometreRows'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import type { Kilometre } from '@/rules/activity/kilometres'
import type { Profile } from '@/rules/activity/profile'
import { DoneRows } from './DoneRows'
import { Graph } from '@/features/activity/route/Graph'
import { WayGraphs } from '@/features/activity/route/WayGraphs'
import { SavedMenu } from './SavedMenu'
import { linesOf } from './lines/linesOf'
import { SavedNumbers } from './SavedNumbers'
import type { Looked } from './useLook'
import { useSentence } from './useSentence'

interface SavedPanelProps {
  item: Activity
  list: ActivityLine[]
  last: ActivityLine | null
  profile: Profile | null
  kms: Kilometre[]
  look: Looked
  onCut?: (() => void) | undefined
}

export function SavedPanel(props: SavedPanelProps): ReactElement {
  const { item, list, last, profile, kms, look, onCut } = props
  const { t, fmt } = useApp()
  const way = useWay()
  const nameOf = useExerciseName()
  const lines = profile ? [] : linesOf({ item, list, t, fmt, way, nameOf })
  const said = useSentence()(item, last, list)
  const line = lines[look.line] ?? lines[0]
  return (
    <>
      <div className="act-head">
        <h1 className="act-name">{titleOf(item, t)}</h1>
        <SavedMenu item={item} onCut={onCut} />
      </div>
      <p className="act-quiet">{`${relDay(item.date, t, fmt.date)}, ${fmt.time(item.startedAt)}`}</p>
      <SavedNumbers item={item} />
      {said && <p className="act-word">{said}</p>}
      {profile && (
        <WayGraphs
          profile={profile}
          metres={item.distanceM ?? 0}
          seconds={item.seconds}
          at={look.at}
          onAt={look.onAt}
        />
      )}
      {line && (
        <>
          <div className="act-words" role="group" aria-label={t('act.graph')}>
            {lines.map(({ key, name }, i) => (
              <button key={key} type="button" aria-pressed={lines[i] === line} onClick={() => look.onLine(i)}>
                {name}
              </button>
            ))}
          </div>
          <Graph line={line} at={look.at} onAt={look.onAt} label={t('act.graph.move')} />
        </>
      )}
      <KilometreRows rows={kms} chosen={look.km} onChoose={look.onKm} />
      <DoneRows item={item} />
      {item.kcal !== null && (
        <h2 className="act-h act-energy">
          <span>
            {t('act.energy')}
            <Info title={t('act.energy')} wiki="activity-energy" more={t('wiki.readMore')}>
              {t('act.energy.info')}
            </Info>
          </span>
          <span className="num">~{fmt.energy(Math.round(item.kcal / 10) * 10)}</span>
        </h2>
      )}
    </>
  )
}

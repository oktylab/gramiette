'use client'
import { type ReactElement, useState } from 'react'
import type { GymSet } from '@/domain/activity'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { ExercisePicker } from '@/features/activity/gym/ExercisePicker'
import { ExerciseRow } from '@/features/activity/gym/ExerciseRow'
import { SetSteppers } from '@/features/activity/gym/SetSteppers'
import { useSetsText } from '@/features/activity/gym/useSetsText'
import { useGym } from '@/features/activity/gym/useGym'
import { Layout } from '@/features/activity/panel/Layout'
import { Bars } from '@/features/activity/picture/Bars'
import { type BarGroup, gymGroups, keyOf, setsOfLast } from '@/features/activity/picture/barGroups'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { LiveFoot } from './LiveFoot'
import type { LiveProps } from './liveProps'

export function GymLive({ going, last, isUp, onUp }: LiveProps): ReactElement {
  const { t, fmt } = useApp()
  const nameOf = useExerciseName()
  const { setText, setsText } = useSetsText()
  const [isAdding, setAdding] = useState(false)
  const gym = useGym(going, last?.detail ?? null)
  const { exercises, chosen, current, aim, restFrom } = gym
  const title = current ? nameOf(current) : t('act.kind.gym')
  const about =
    restFrom === null
      ? t('act.gym.next', { what: setText(aim) })
      : `${t('act.resting')} ${clockText(going.seconds - restFrom)}`
  const groups = gymGroups(exercises, last?.detail ?? null, chosen).map((group) => {
    const exercise = exercises.find((other) => keyOf(other) === group.key)
    return { ...group, name: exercise && nameOf(exercise), isQuiet: exercise !== current }
  })
  const label = (value: number, { unit }: BarGroup): string =>
    unit === 'kg' ? fmt.num(fmt.weightValue(value), 1) : fmt.num(value, 0)

  function aboutOf(sets: GymSet[], before: GymSet[]): string | null {
    if (sets.length) return setsText(sets)
    return before.length ? t('act.lastTime', { what: setsText(before) }) : null
  }

  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={onUp}
      picture={(room) => (
        <Stage room={room} title={title} about={going.isPaused ? t('act.paused') : about}>
          <Bars groups={groups} label={label} />
        </Stage>
      )}
      foot={<LiveFoot going={going} main={{ label: t('act.setDone'), run: gym.finishSet }} />}
    >
      <SetSteppers set={aim} onChange={gym.setAim} />
      <div>
        {exercises.map((exercise, i) => {
          const before = setsOfLast(last?.detail ?? null, exercise)
          const { sets } = exercise
          return (
            <ExerciseRow
              key={keyOf(exercise)}
              name={nameOf(exercise)}
              about={aboutOf(sets, before)}
              isChosen={i === chosen}
              onChoose={() => gym.choose(i)}
              onUndo={sets.length ? () => gym.takeBack(i) : undefined}
            />
          )
        })}
      </div>
      <button type="button" className="act-row" onClick={() => setAdding(true)}>
        {t('act.gym.add')}
      </button>
      <ExercisePicker
        open={isAdding}
        there={exercises.map(keyOf)}
        onClose={() => setAdding(false)}
        onPick={(exercise) => {
          gym.add(exercise)
          setAdding(false)
        }}
      />
    </Layout>
  )
}

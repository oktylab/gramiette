'use client'
import { type ReactElement, useState } from 'react'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { ExercisePicker } from '@/features/activity/gym/ExercisePicker'
import { ExerciseRows } from '@/features/activity/gym/ExerciseRows'
import { SetSteppers } from '@/features/activity/gym/SetSteppers'
import { useGym } from '@/features/activity/gym/useGym'
import { useSetsText } from '@/features/activity/gym/useSetsText'
import { Layout } from '@/features/activity/panel/Layout'
import { Bars } from '@/features/activity/picture/Bars'
import { type BarGroup, gymGroups, keyOf, setsOfLast } from '@/features/activity/picture/barGroups'
import { Stage } from '@/features/activity/picture/Stage'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import { LiveFoot } from '@/features/activity/live/LiveFoot'
import type { LiveProps } from '@/features/activity/live/liveProps'
import { TakeBack } from './TakeBack'

// The others are in the panel under the weight, and the name over the picture pulls it up.
export function GymLive({ going, last }: LiveProps): ReactElement {
  const { t, fmt } = useApp()
  const nameOf = useExerciseName()
  const { setsText } = useSetsText()
  const [isUp, setUp] = useState(false)
  const [isAdding, setAdding] = useState(false)
  const before = last?.detail ?? null
  const gym = useGym(going, before)
  const { exercises, chosen, current, aim, restFrom, takeBack } = gym
  const { isPaused, seconds } = going
  const groups = gymGroups(exercises, before, chosen).map((group) => {
    const exercise = exercises.find((other) => keyOf(other) === group.key)
    return { ...group, name: exercise && nameOf(exercise), isQuiet: exercise !== current }
  })
  const label = (value: number, { unit }: BarGroup): string =>
    unit === 'kg' ? fmt.num(fmt.weightValue(value), 1) : fmt.num(value, 0)

  const about = ((): string | null => {
    if (isPaused) return t('act.paused')
    if (restFrom !== null) return `${t('act.resting')} ${clockText(seconds - restFrom)}`
    const sets = current ? setsOfLast(before, current) : []
    return sets.length ? t('act.lastTime', { what: setsText(sets) }) : null
  })()

  return (
    <Layout
      size="going"
      isUp={isUp}
      onUp={setUp}
      picture={(room) => (
        <Stage
          room={room}
          title={current ? nameOf(current) : t('act.kind.gym')}
          about={about}
          onTitle={() => setUp(!isUp)}
        >
          <Bars groups={groups} label={label} />
        </Stage>
      )}
      over={takeBack && !isPaused && <TakeBack onBack={takeBack} />}
      foot={<LiveFoot going={going} main={{ label: t('act.setDone'), run: gym.finishSet }} />}
    >
      <SetSteppers set={aim} onChange={gym.setAim} />
      <ExerciseRows
        exercises={exercises}
        chosen={chosen}
        before={before}
        onChoose={gym.choose}
        onAdd={() => setAdding(true)}
      />
      <ExercisePicker
        open={isAdding}
        exercises={exercises}
        chosen={chosen}
        onClose={() => setAdding(false)}
        onChoose={(i) => {
          gym.choose(i)
          setAdding(false)
        }}
        onAdd={(exercise) => {
          gym.add(exercise)
          setAdding(false)
        }}
      />
    </Layout>
  )
}

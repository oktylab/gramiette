import type { ActivityLine } from '@/contracts/activities'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { useApp } from '@/page/app/useApp'
import { sentenceOf } from './sentenceOf'

type Say = (item: ActivityLine, last: ActivityLine | null, list: ActivityLine[]) => string | null

export function useSentence(): Say {
  const { t, fmt } = useApp()
  const nameOf = useExerciseName()
  return (item, last, list) => {
    const sentence = sentenceOf(item, last, list)
    if (!sentence) return null
    const { key, values, lifted } = sentence
    return t(key, {
      ...values,
      ...(lifted && {
        kg: `${fmt.num(fmt.weightValue(lifted.kg), 1)} ${fmt.weightUnit}`,
        what: nameOf(lifted.exercise),
      }),
    })
  }
}

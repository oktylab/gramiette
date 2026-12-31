import { BODY_RANGE } from '@/shared/config/body/body'
import { LETTERS } from '@/shared/config/foods/limits'
import { LIFE_STAGES } from '@/shared/enums/person'
import { round10 } from '@/shared/utils/numbers'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { type Person, personOf } from '@/shared/calculations/energy/person'
import { youChoice } from './youSettings'
import type { YouChoice, YouNow, YouSetting } from '@/frontend/features/you/schemas/youSettings'
import { bodyRanges } from '@/frontend/utils/body/bodyRanges'
import { heightText } from '@/frontend/utils/body/bodyHeightText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bodySettings(now: YouNow): YouSetting[] {
  const { t, user } = now
  const { birthYear, heightCm } = bodyRanges()
  return [
    {
      id: 'name',
      kind: 'text',
      title: t('you.name'),
      value: user.displayName,
      most: LETTERS.displayName,
      saves: (name) => ({ displayName: name.trim() }),
    },
    sexSetting(now),
    {
      id: 'birthYear',
      kind: 'figure',
      field: 'birthYear',
      title: t('you.birthYear'),
      value: user.birthYear,
      text: String,
      ...birthYear,
      saves: (year) => ({ birthYear: year }),
    },
    {
      id: 'height',
      kind: 'figure',
      field: 'heightCm',
      title: t('you.height'),
      value: user.heightCm,
      text: (cm) => heightText(cm, user.unitSystem === 'imperial'),
      ...heightCm,
      saves: (cm) => ({ heightCm: cm === null ? null : Math.round(cm) }),
    },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activitySettings({ t, fmt, user }: YouNow, person: Person | null): YouSetting[] {
  const { sex, lifeStage, measuredRestingKcal, trainingDays, settings } = user
  const adds = (days: number): string | undefined => {
    const guess = person && firstGuess({ ...person, trainingDays: days }, energyConfig(settings.energyModel))
    return guess && guess.training > 0
      ? t('activity.training.adds', { v: fmt.energy(round10(guess.training)) })
      : undefined
  }
  const { least: min, most: max } = BODY_RANGE.restingKcal
  const life = youChoice(
    'life',
    t('you.life'),
    lifeStage,
    LIFE_STAGES.map((value) => ({ value, label: t(`you.life.${value}`), saves: { lifeStage: value } })),
  )
  return [
    youChoice(
      'trainingDays',
      t('activity.training'),
      trainingDays ?? 0,
      [0, 1, 2, 3, 4, 5, 6, 7].map((value) => ({
        value,
        label: String(value),
        subtitle: adds(value),
        saves: { trainingDays: value },
      })),
    ),
    {
      id: 'restingKcal',
      kind: 'figure',
      field: 'restingKcal',
      title: t('you.restingKcal'),
      value: measuredRestingKcal,
      text: fmt.energy,
      min,
      max,
      canBeEmpty: true,
      saves: (kcal) => ({ measuredRestingKcal: kcal === null ? null : Math.round(kcal) }),
    },
    ...(sex !== 'male' || lifeStage !== 'none' ? [life] : []),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function personNow(user: User, state: ReadyEnergy): Person | null {
  const { person } = personOf(user, state.body.trendKg, state.today, { recorded: state.burn.recorded })
  return person && { ...person, measuredRestingKcal: state.burn.resting.kcal }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sexSetting({ t, user }: YouNow): YouChoice {
  const choices = [
    { id: 'male', saves: { sex: 'male', calcAs: null } },
    { id: 'female', saves: { sex: 'female', calcAs: null } },
    { id: 'other', saves: { sex: 'other', calcAs: null } },
    { id: 'otherMale', saves: { sex: 'other', calcAs: 'male' } },
    { id: 'otherFemale', saves: { sex: 'other', calcAs: 'female' } },
  ] as const
  const calcAs = user.sex === 'other' ? user.calcAs : null
  return {
    id: 'sex',
    kind: 'choice',
    title: t('you.sex'),
    none: t('you.none'),
    value: choices.find(({ saves }) => saves.sex === user.sex && saves.calcAs === calcAs)?.id ?? '',
    options: choices.map(({ id, saves }) => ({ value: id, label: t(`you.sex.${id}`), saves })),
  }
}

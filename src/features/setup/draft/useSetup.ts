// eslint-disable-next-line no-restricted-imports -- the setup stands outside of the app, and only Next leads from one to the other
import { useRouter } from 'next/navigation'
import { type Saving, useSave } from '@/page/api/useSave'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { goBack } from '@/page/gestures/pages/goBack'
import { pageHistory } from '@/page/gestures/pages/PageHistory'
import { saveSetup } from './saveSetup'
import { type Answers, useDraft } from './useDraft'

interface Setup extends Answers, Pick<Saving, 'saving'> {
  leave: () => Promise<void>
  finish: () => Promise<void>
}

export function useSetup(isAgain: boolean): Setup {
  const router = useRouter()
  const changePrefs = usePrefs({ keepsTarget: true })
  const { saving, save } = useSave()
  const answers = useDraft()

  async function leave(): Promise<void> {
    if (isAgain) return pageHistory.canGoBack() ? goBack() : router.replace('/you')
    if (await changePrefs({ settings: { onboarded: true } })) router.replace('/')
  }

  async function saveAll(): Promise<void> {
    const { sex, calcAs, birthYear, heightCm, everyday, trainingDays, activityFactor } = answers.draft
    if (!answers.result || !heightCm) return
    await saveSetup(answers)
    const isSaved = await changePrefs({
      sex,
      calcAs: sex === 'other' ? calcAs : null,
      birthYear,
      heightCm: Math.round(heightCm),
      everyday,
      trainingDays,
      activityFactor,
      settings: { onboarded: true },
    })
    if (isSaved) router.replace('/')
  }

  return { ...answers, saving, leave, finish: () => save(saveAll) }
}

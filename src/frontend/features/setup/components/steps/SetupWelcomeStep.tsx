import type { ReactElement } from 'react'
import { UiChoice } from '@/frontend/components/ui'
import { MARK } from '@/frontend/config/mark/mark'
import { APP } from '@/shared/config/system/app'
import { LOOK_LANGUAGES } from '@/frontend/config/look/lookLanguages'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { uiEmoji } from '@/frontend/utils/ui/uiEmoji'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupWelcomeStepProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupWelcomeStep(_props: SetupWelcomeStepProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: change } = useProfileChange()
  return (
    <div className="grid h-full content-center justify-items-center text-center *:last:w-[min(100%,260px)]">
      <div
        className="relative grid aspect-square w-[calc(var(--far)*2+56px)] place-items-center [--far:clamp(104px,34vw,134px)]"
        aria-hidden="true"
      >
        <span className="grid aspect-square w-[calc(var(--far)*1.24)] place-items-center rounded-circle bg-accent text-on-accent">
          <svg width={92} height={92} viewBox="12 10 232 232" aria-hidden="true" fill="currentColor">
            {MARK.map(({ path, strength }) => (
              <path key={path} d={path} fillOpacity={strength} />
            ))}
          </svg>
        </span>
        {(['avocado', 'berry', 'croissant', 'fish', 'carrot', 'egg', 'cheese', 'grape'] as const).map((name, i) => (
          <img
            key={name}
            className="absolute inset-0 m-auto aspect-square w-54 transform-[rotate(calc(var(--i)*45deg))_translateY(calc(-1*var(--far)))_rotate(calc(var(--i)*-45deg))] animate-setup-serve even:w-62"
            src={uiEmoji(name)}
            alt=""
            style={{ '--i': i }}
          />
        ))}
      </div>
      <h1 className="mt-group text-48 leading-1 font-780 tracking-50">{APP.name}</h1>
      <p className="mt-12 mb-30 text-19 text-label-2">{t('setup.hi')}</p>
      <UiChoice
        label={t('setup.language')}
        options={uiChoices(
          LOOK_LANGUAGES.map(({ id, name }) => ({ value: id, label: name })),
          LOOK_LANGUAGES.find(({ id }) => id === user.locale)?.id ?? 'en',
          (locale) => change({ locale }),
        )}
      />
    </div>
  )
}

import { type ReactElement, type ReactNode, useState } from 'react'
import { UiSection, UiSheet, UiButton } from '@/frontend/components/ui'
import { WikiSourceRow } from '@/frontend/components/wiki/WikiSourceRow'
import { WikiSourceSheet } from '@/frontend/components/wiki/WikiSourceSheet'
import { useWiki } from '@/frontend/hooks/useWiki'
import type { WikiRef } from '@/frontend/schemas/wiki'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouMathsRow } from './YouMathsRow'
import { YOU_STEP_ABOUT } from '@/frontend/features/you/config/youSteps'
import { isFood, stepTitle, type YouStepShown } from '@/frontend/features/you/utils/maths/youSteps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouStepSheetProps {
  step: YouStepShown
  onClose: () => void
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouStepSheet({ step, onClose, children }: YouStepSheetProps): ReactElement {
  const { t } = useApp()
  const refs = useWiki().refs
  const [source, setSource] = useState<WikiRef | null>(null)
  const { id, value, formula, info, papers } = step
  const { wiki, isOurs, settings = [] } = YOU_STEP_ABOUT[id]
  const found = papers.flatMap((key) => refs[key] ?? [])
  return (
    <UiSheet isOpen onClose={onClose} title={stepTitle(id, t)}>
      <div className="grid gap-12 pb-20 leading-[1.625] text-label-2">
        {formula && (
          <p className="text-label tabular-nums">
            {formula}{' '}
            <b className="font-600 whitespace-nowrap">{`${isFood(id) || id === 'held' ? '≈' : '='} ${value}`}</b>
          </p>
        )}
        {info && <p>{info}</p>}
        {isOurs && <p className="text-14/1.42">{t('you.how.ours')}</p>}
      </div>
      {children}
      {settings.length > 0 && (
        <UiSection>
          {settings.map((setting) => (
            <YouMathsRow key={setting} id={setting} />
          ))}
        </UiSection>
      )}
      {found.length > 0 && (
        <UiSection title={t('you.how.papers')}>
          {found.map((paper) => (
            <WikiSourceRow key={paper.title} source={paper} onOpen={setSource} />
          ))}
        </UiSection>
      )}
      <UiButton icon="book" href={`/wiki/${wiki}`} onClick={onClose}>
        {t('common.readMore')}
      </UiButton>
      <WikiSourceSheet source={source} onClose={() => setSource(null)} />
    </UiSheet>
  )
}

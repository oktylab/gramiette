import type { ReactElement } from 'react'
import { UiChoice, UiFigure } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouAutoChoiceProps {
  title: string
  isOwn: boolean
  automatic: string | null
  onOwn: (isOwn: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouAutoChoice({ title, isOwn, automatic, onOwn }: YouAutoChoiceProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      <div className="mb-12">
        <UiChoice
          label={title}
          options={uiChoices(
            [
              { value: 'auto', label: t('you.set.auto') },
              { value: 'own', label: t('you.set.own') },
            ],
            isOwn ? 'own' : 'auto',
            (choice) => onOwn(choice === 'own'),
          )}
        />
      </div>
      {!isOwn && automatic && <UiFigure as={<p className="py-12 text-center" />}>{automatic}</UiFigure>}
    </>
  )
}

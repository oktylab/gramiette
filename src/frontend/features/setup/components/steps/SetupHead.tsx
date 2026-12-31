import type { ReactElement } from 'react'
import { UiIconButton, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupHeadProps {
  at: number
  count: number
  onBack: (() => void) | undefined
  onClose: (() => void) | undefined
  onSkip: (() => void) | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupHead({ at, count, onBack, onClose, onSkip }: SetupHeadProps): ReactElement {
  const { t } = useApp()
  const onLeft = onBack ?? onClose
  return (
    <header className="sticky top-0 z-5 grid min-h-48 grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center bg-page *:first:-ms-8 *:first:justify-self-start *:last:-me-8 *:last:justify-self-end">
      {onLeft ? (
        <UiIconButton
          icon={onBack ? 'chevronLeft' : 'xmark'}
          label={onBack ? t('setup.back') : t('setup.close')}
          onClick={onLeft}
        />
      ) : (
        <span />
      )}
      <div
        className={`h-6 w-132 max-w-full overflow-hidden rounded-pill bg-soft ${at === 0 ? 'invisible' : ''}`}
        role="img"
        aria-label={t('setup.progress.aria', { n: at + 1, of: count })}
      >
        <i
          className="block h-full w-[calc(var(--v)*100%)] rounded-pill bg-accent-line transition-[width] duration-slow ease-soft"
          style={{ '--v': at / (count - 1) }}
        />
      </div>
      {onSkip ? (
        <UiButton look="dim" size="small" onClick={onSkip}>
          {t('setup.skip')}
        </UiButton>
      ) : (
        <span />
      )}
    </header>
  )
}

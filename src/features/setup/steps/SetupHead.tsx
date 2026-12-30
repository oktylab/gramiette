import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface SetupHeadProps {
  at: number
  count: number
  onBack: (() => void) | undefined
  onClose: (() => void) | undefined
  onSkip: (() => void) | undefined
}

export function SetupHead({ at, count, onBack, onClose, onSkip }: SetupHeadProps): ReactElement {
  const { t } = useApp()
  const onLeft = onBack ?? onClose
  return (
    <header className="su-top">
      {onLeft ? (
        <button
          type="button"
          className="iconbtn bare"
          aria-label={onBack ? t('setup.back') : t('setup.close')}
          onClick={onLeft}
        >
          <Icon name={onBack ? 'chevronLeft' : 'xmark'} />
        </button>
      ) : (
        <span />
      )}
      <div
        className={at === 0 ? 'su-way none' : 'su-way'}
        role="img"
        aria-label={t('setup.progress.aria', { n: at + 1, of: count })}
      >
        <i style={{ '--v': at / (count - 1) }} />
      </div>
      {onSkip ? (
        <button type="button" className="btn plain dim sm" onClick={onSkip}>
          {t('setup.skip')}
        </button>
      ) : (
        <span />
      )}
    </header>
  )
}

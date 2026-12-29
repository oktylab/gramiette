import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface SetupHeadProps {
  /** the place of this step, from 0 */
  at: number
  count: number
  /** missing on the first step */
  onBack: (() => void) | undefined
  /** only when it was opened from the settings */
  onClose: (() => void) | undefined
  /** only on the first start */
  onSkip: (() => void) | undefined
}

// A step back or the way out, how far one is, and Skip. What is missing keeps its place, so that the dots stay in the
// middle.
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
      <div className="su-dots" role="img" aria-label={t('setup.progress.aria', { n: at + 1, of: count })}>
        {Array.from({ length: count }, (_, i) => (
          <i key={i} className={i <= at ? 'on' : ''} />
        ))}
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

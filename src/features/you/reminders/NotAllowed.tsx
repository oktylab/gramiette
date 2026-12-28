import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

const WHY = { denied: 'you.remind.blocked', prompt: 'you.remind.ask', browser: 'you.remind.browser' } as const

interface NotAllowedProps {
  state: keyof typeof WHY
  onAllow: () => void
}

export function NotAllowed({ state, onAllow }: NotAllowedProps): ReactElement {
  const { t } = useApp()
  return (
    <Section>
      <Row icon="bell" title={t(WHY[state])}>
        {state === 'prompt' && (
          <button type="button" className="btn primary sm" onClick={onAllow}>
            {t('you.remind.allow')}
          </button>
        )}
      </Row>
    </Section>
  )
}

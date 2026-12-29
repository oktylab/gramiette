import type { ReactElement } from 'react'
import { translator } from '@/i18n'
import { deviceLocale } from '@/i18n/locales'
import type { ApiError } from '@/page/api/ApiError'

// In the language of the phone: the one of the person is in the database that did not open.
export function StartFailed({ error }: { error: ApiError }): ReactElement {
  const t = translator(deviceLocale())
  return (
    <div className="app grid min-h-dvh content-center">
      <section className="empty">
        <b>{t('engine.failed')}</b>
        <p className="small muted mb-3">{error.message}</p>
        <button type="button" className="btn sm" onClick={() => window.location.reload()}>
          {t('common.retry')}
        </button>
      </section>
    </div>
  )
}

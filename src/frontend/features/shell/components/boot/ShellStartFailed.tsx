import type { ReactElement } from 'react'
import { translator } from '@/shared/i18n/language/translator'
import { deviceLocale } from '@/shared/utils/locales'
import { UI_EMPTY_LOOK, UI_PAGE_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiButton } from '@/frontend/components/ui'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellStartFailedProps {
  error: unknown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellStartFailed({ error }: ShellStartFailedProps): ReactElement {
  const t = translator(deviceLocale())
  return (
    <div className={uiLooks('grid min-h-dvh content-center', UI_PAGE_LOOKS.alone)}>
      <section className={UI_EMPTY_LOOK}>
        <b className="mb-4 block text-17 font-600 text-label">{t('engine.failed')}</b>
        <p className="mb-12 text-14/1.42 text-label-2">{error instanceof Error ? error.message : String(error)}</p>
        <UiButton size="medium" onClick={() => window.location.reload()}>
          {t('common.retry')}
        </UiButton>
      </section>
    </div>
  )
}

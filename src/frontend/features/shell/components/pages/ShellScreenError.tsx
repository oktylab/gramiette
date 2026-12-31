'use client'
import { type ReactElement, useEffect } from 'react'
import { UiIcon, UiButton } from '@/frontend/components/ui'
import { UI_EMPTY_LOOK } from '@/frontend/config/ui/uiPageLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppOffline } from '@/frontend/hooks/app/useAppOffline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellScreenErrorProps {
  error: Error
  onReset: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellScreenError({ error, onReset }: ShellScreenErrorProps): ReactElement {
  const { t } = useApp()
  const isOffline = useAppOffline()
  useEffect(() => console.error(error), [error])
  const failure = isOffline
    ? { icon: 'cloudSlash', title: t('error.screen.offlineTitle'), text: t('error.screen.offlineBody'), again: onReset }
    : {
        icon: 'warning',
        title: t('error.screen.title'),
        text: t('error.screen.body'),
        again: () => window.location.reload(),
      }
  return (
    <div className={uiLooks('mt-[22vh]', UI_EMPTY_LOOK)}>
      <div className="mx-auto mb-14 size-52 text-26">
        <UiIcon name={failure.icon} />
      </div>
      <h1 className="mb-4 text-20 font-600 text-label">{failure.title}</h1>
      <p className="mx-auto mt-6 max-w-300 text-14/1.42">{failure.text}</p>
      <div className="mt-18 flex justify-center gap-8">
        <UiButton size="medium" icon="repeat" onClick={failure.again}>
          {t('common.retry')}
        </UiButton>
        <UiButton look="primary" size="medium" icon="house" href="/">
          {t('error.screen.today')}
        </UiButton>
      </div>
    </div>
  )
}

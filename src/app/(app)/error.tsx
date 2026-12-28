'use client'
import Link from 'next/link'
import { type ReactNode, useEffect } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useOffline } from '@/page/app/useOffline'

interface Props {
  error: Error
  reset: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A screen that failed. Offline it is almost always one this device has not opened before: say so, and point to what works.
export default function ScreenError({ error, reset }: Props): ReactNode {
  const { t } = useApp()
  const isOffline = useOffline()
  useEffect(() => console.error(error), [error])
  const failure = isOffline
    ? { icon: 'cloudSlash', title: t('error.screen.offlineTitle'), text: t('error.screen.offlineBody'), again: reset }
    : { icon: 'warning', title: t('error.screen.title'), text: t('error.screen.body'), again: reloadPage }
  return (
    <div className="empty mt-[22vh]">
      <div className="mx-auto mb-[14px] size-[52px] text-[1.625rem]">
        <Icon name={failure.icon} />
      </div>
      <h1 className="mb-1 text-[1.25rem] font-semibold text-label">{failure.title}</h1>
      <p className="small mx-auto mt-1.5 max-w-[300px]">{failure.text}</p>
      <div className="mt-[18px] flex justify-center gap-2">
        <button type="button" className="btn sm" onClick={() => failure.again()}>
          <Icon name="repeat" /> {t('common.retry')}
        </button>
        <Link href="/" className="btn primary sm">
          <Icon name="house" /> {t('error.screen.today')}
        </Link>
      </div>
    </div>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reloadPage(): void {
  window.location.reload()
}

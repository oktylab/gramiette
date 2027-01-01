'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { UiButton } from '@/frontend/components/ui'
import { UI_EMPTY_LOOK, UI_PAGE_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useShellBootText } from '@/frontend/features/shell/hooks/useShellBootText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellNotFoundProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellNotFound(_props: ShellNotFoundProps): ReactElement {
  const t = useShellBootText()
  return (
    <main className={UI_PAGE_LOOKS.alone}>
      <div className={uiLooks('mt-[28vh]', UI_EMPTY_LOOK)}>
        <h1 className="mb-4 text-22 font-600 text-label">{t('notFound.title')}</h1>
        <p className="text-14/1.42">{t('notFound.text')}</p>
        <div className="mt-16">
          <UiButton as={<Link href="/" />} look="primary" size="medium">
            {t('notFound.cta')}
          </UiButton>
        </div>
      </div>
    </main>
  )
}

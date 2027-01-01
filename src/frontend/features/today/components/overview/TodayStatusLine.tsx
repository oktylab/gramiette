import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import type { ReactElement } from 'react'
import { UiIcon, UiIconButton, UiPageLink } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useTodayHasTarget } from '@/frontend/features/today/hooks/useTodayHasTarget'
import { useAppStoredText } from '@/frontend/hooks/app/useAppStoredText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayStatusLineProps {
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayStatusLine({ today }: TodayStatusLineProps): ReactElement | null {
  const { t } = useApp()
  const hasTarget = useTodayHasTarget(today)
  const [closed, close] = useAppStoredText(STORAGE_KEYS.statusClosed)
  if (hasTarget || closed === 'target') return null
  return (
    <div className="mb-group flex min-h-44 items-center gap-4 px-4 text-15 text-label-2">
      <UiPageLink href="/settings/plan" className="flex min-h-44 min-w-0 flex-1 items-center gap-10">
        <UiIcon name="target" />
        <span className="min-w-0 flex-1">{t('today.setTarget')}</span>
      </UiPageLink>
      <UiIconButton look="small" icon="xmark" label={t('common.close')} onClick={() => close('target')} />
    </div>
  )
}

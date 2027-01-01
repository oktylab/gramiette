import type { ReactElement } from 'react'
import { UiPickFile } from '@/frontend/components/ui'
import { PHONE_RESTORE } from '@/frontend/config/phone'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { PhoneRestore } from '@/frontend/hooks/phone/usePhoneRestore'
import { PhoneRestoreSheet } from './PhoneRestoreSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PhoneRestoreFileProps {
  restore: PhoneRestore
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function PhoneRestoreFile({ restore: { input, now, begin } }: PhoneRestoreFileProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      <UiPickFile ref={input} accept={PHONE_RESTORE.types} label={t('you.restore.yes')} onFile={begin} />
      {now && <PhoneRestoreSheet now={now} />}
    </>
  )
}

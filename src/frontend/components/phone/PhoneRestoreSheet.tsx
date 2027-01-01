import { type ReactElement, useState } from 'react'
import { UiMovingMark, UiSheet } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneFileJob } from '@/frontend/hooks/phone/usePhoneFileJob'
import type { PhoneRestoring } from '@/frontend/hooks/phone/usePhoneRestore'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PhoneRestoreSheetProps {
  now: PhoneRestoring
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function PhoneRestoreSheet({ now: { file, isCounted } }: PhoneRestoreSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const job = usePhoneFileJob()
  const [done, setDone] = useState(0)
  if (job && job.done !== done) setDone(job.done)
  const percent = Math.round(done * 100)
  const room = '\u2007'.repeat(3 - String(percent).length)
  const word = t('you.restore.running')
  return (
    <UiSheet isOpen size="full" onClose={null} title={t('you.restore')}>
      <div className="grid min-h-[60dvh] grid-cols-1 place-items-center">
        <UiMovingMark says={isCounted ? `${word}, ${fmt.num(percent, 0)}\u00a0%${room}` : word} what={file.name} />
      </div>
    </UiSheet>
  )
}

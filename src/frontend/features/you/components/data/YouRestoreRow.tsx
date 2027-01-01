import type { ReactElement } from 'react'
import { PhoneRestoreFile } from '@/frontend/components/phone/PhoneRestoreFile'
import { useApp } from '@/frontend/hooks/app/useApp'
import { usePhoneRestore } from '@/frontend/hooks/phone/usePhoneRestore'
import { noticeQuestions } from '@/frontend/services/notices/NoticeQuestions'
import { YouFileJobRow } from './YouFileJobRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouRestoreRowProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouRestoreRow(_props: YouRestoreRowProps): ReactElement {
  const { t } = useApp()
  const restore = usePhoneRestore()

  async function askThenPick(): Promise<void> {
    const isSure = await noticeQuestions.ask({
      title: t('you.restore'),
      text: t('you.restore.ask'),
      action: t('you.restore.yes'),
      cancel: t('common.cancel'),
      danger: true,
    })
    if (isSure) restore.choose()
  }

  return (
    <YouFileJobRow
      kind="restore"
      title={t('you.restore')}
      running={t('you.restore.running')}
      onGo={() => void askThenPick()}
    >
      <PhoneRestoreFile restore={restore} />
    </YouFileJobRow>
  )
}

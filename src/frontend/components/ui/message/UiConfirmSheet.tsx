import { type ReactElement, useSyncExternalStore } from 'react'
import { UiSheet } from '@/frontend/components/ui/sheet/UiSheet'
import { noticeQuestions } from '@/frontend/services/notices/NoticeQuestions'
import { UiButton } from '@/frontend/components/ui/choice/UiButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiConfirmSheetProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiConfirmSheet(_props: UiConfirmSheetProps): ReactElement | null {
  const question = useSyncExternalStore(noticeQuestions.subscribe, noticeQuestions.now, () => null)
  if (!question) return null
  const { title, text, action, cancel, danger, answer } = question
  return (
    <UiSheet isOpen onClose={() => answer(false)} title={title}>
      {text && <p className="mb-20 text-label-2">{text}</p>}
      <div className="grid gap-8">
        <UiButton look={danger ? 'danger' : 'primary'} onClick={() => answer(true)}>
          {action}
        </UiButton>
        <UiButton look="dim" onClick={() => answer(false)}>
          {cancel}
        </UiButton>
      </div>
    </UiSheet>
  )
}

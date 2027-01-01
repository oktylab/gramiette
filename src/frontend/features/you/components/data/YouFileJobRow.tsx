import type { ReactElement, ReactNode } from 'react'
import { UiRow, UiRunningRow, UiRowBox } from '@/frontend/components/ui'
import { usePhoneFileJob } from '@/frontend/hooks/phone/usePhoneFileJob'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouFileJobRowProps {
  kind: 'restore' | 'import'
  title: string
  running: string
  onGo: () => void
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouFileJobRow({ kind, title, running, onGo, children }: YouFileJobRowProps): ReactElement {
  const job = usePhoneFileJob()
  return (
    <UiRowBox id={kind}>
      {children}
      {job?.kind === kind ? (
        <UiRunningRow title={running} done={job.done} />
      ) : (
        <UiRow title={title} hasChevron onClick={() => job ?? onGo()} />
      )}
    </UiRowBox>
  )
}

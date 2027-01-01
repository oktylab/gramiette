import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import { SHELL_LOG_FOLLOW_LOOK, SHELL_LOG_HANDLE_LOOK, SHELL_LOG_LOOK } from '@/frontend/features/shell/config/shellLog'
import { useShellLog } from '@/frontend/features/shell/hooks/useShellLog'
import { useShellLogHeight } from '@/frontend/features/shell/hooks/useShellLogHeight'
import { useShellTyping } from '@/frontend/features/shell/hooks/useShellTyping'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ShellLogRow } from './ShellLogRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellLogPanelProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellLogPanel(_props: ShellLogPanelProps): ReactElement {
  const { t } = useApp()
  const isTyping = useShellTyping()
  const handle = useShellLogHeight(!isTyping)
  const { rows, list, follow } = useShellLog()
  return (
    <section data-log-panel className={SHELL_LOG_LOOK} inert={isTyping} aria-label={t('you.developer.panel')}>
      <button ref={handle} type="button" className={SHELL_LOG_HANDLE_LOOK} aria-label={t('you.developer.height')} />
      <div
        ref={list}
        className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain pb-under font-mono text-12/1.35 tracking-0 [overflow-anchor:none]"
      >
        {rows.map(({ key, entry }) => (
          <ShellLogRow key={key} entry={entry} />
        ))}
      </div>
      {follow && (
        <div className={SHELL_LOG_FOLLOW_LOOK}>
          <UiIconButton icon="arrowDown" look="float" label={t('you.developer.follow')} onClick={follow} />
        </div>
      )}
    </section>
  )
}

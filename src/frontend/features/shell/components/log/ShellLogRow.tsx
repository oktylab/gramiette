import { memo, type ReactElement, useState } from 'react'
import { SHELL_LOG_ROW_LOOK } from '@/frontend/features/shell/config/shellLog'
import { type ShellLogEntry, shellLogTime } from '@/frontend/features/shell/utils/shellLogRead'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { ShellLogTree } from './ShellLogTree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellLogRowProps {
  entry: ShellLogEntry
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ShellLogRow = memo(function ShellLogRow({ entry }: ShellLogRowProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const { at, what, name } = entry
  return (
    <div
      className={uiLooks(
        'flex-none border-b border-hairline [contain-intrinsic-height:auto_36px] [content-visibility:auto]',
        'failed' in entry ? 'bg-danger/12' : '',
      )}
    >
      <button type="button" className={SHELL_LOG_ROW_LOOK} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span className="flex w-68 flex-none">
          <span className="max-w-full truncate rounded-pill border border-hairline px-7 py-1 text-label-2">
            {String(what ?? '')}
          </span>
        </span>
        <span className="min-w-0 flex-1 truncate">{String(name)}</span>
        <span className="flex-none text-label-3 tabular-nums">{shellLogTime(at, new Date().getTimezoneOffset())}</span>
      </button>
      {isOpen && (
        <div className="mx-12 mb-10 rounded-control bg-field p-12 select-text">
          <ShellLogTree value={entry} />
        </div>
      )}
    </div>
  )
})

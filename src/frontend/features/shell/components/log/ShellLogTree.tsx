import type { ReactElement } from 'react'
import { SHELL_LOG_INK_LOOKS } from '@/frontend/features/shell/config/shellLog'
import { shellLogInk } from '@/frontend/features/shell/utils/shellLogRead'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellLogTreeProps {
  value: object
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellLogTree({ value }: ShellLogTreeProps): ReactElement {
  return (
    <ul className="grid gap-4">
      {Object.entries(value).map(([name, one]: [string, unknown]) => (
        <li key={name} className="wrap-break-word">
          {typeof one === 'object' && one ? (
            <details open={name === 'failed'}>
              <summary className="marker:text-label-3">
                <span className="text-code-name">{name}</span>
                <span className="text-label-3">
                  {Array.isArray(one) ? ` [${one.length}]` : ` {${Object.keys(one).length}}`}
                </span>
              </summary>
              <div className="mt-4 ml-3 border-l border-hairline pl-12">
                <ShellLogTree value={one} />
              </div>
            </details>
          ) : (
            <>
              <span className="text-code-name">{name}</span>
              <span className="text-label-3">: </span>
              <span className={SHELL_LOG_INK_LOOKS[shellLogInk(one)]}>{String(one)}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

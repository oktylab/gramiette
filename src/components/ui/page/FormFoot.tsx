import type { ReactElement, ReactNode } from 'react'

export function FormFoot({ children }: { children: ReactNode }): ReactElement {
  return <div className="form-foot">{children}</div>
}

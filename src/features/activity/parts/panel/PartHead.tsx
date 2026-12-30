import type { ReactElement, ReactNode } from 'react'

interface PartHeadProps {
  sign: ReactNode
  name: string
  about: string
  children?: ReactNode
}

// What is looked at: how it is drawn on the map, what it is, and when.
export function PartHead({ sign, name, about, children }: PartHeadProps): ReactElement {
  return (
    <div className="part-head num">
      {sign}
      <span role="status">
        <b>{name}</b>
        <small>{about}</small>
      </span>
      {children}
    </div>
  )
}

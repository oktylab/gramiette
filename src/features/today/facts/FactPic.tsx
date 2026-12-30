import type { ReactElement } from 'react'

export function FactPic({ name }: { name: 'scale' | 'shoe' | 'drop' }): ReactElement {
  return (
    <span className="fpic" aria-hidden="true">
      <img className="icn" src={`/foods/_${name}.svg`} alt="" />
    </span>
  )
}

import type { ReactElement } from 'react'

// Weight, activity and drinks beside the pictures of the food.
export function FactPic({ name }: { name: 'scale' | 'shoe' | 'drop' }): ReactElement {
  return (
    <span className="fpic" aria-hidden="true">
      <img className="icn" src={`/foods/_${name}.svg`} alt="" />
    </span>
  )
}

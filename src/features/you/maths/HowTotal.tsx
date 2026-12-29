import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface HowTotalProps {
  title: string
  kcal: number
  /** the rows over it come to a little more or less: a target goes in tens */
  isRounded?: boolean
}

export function HowTotal({ title, kcal, isRounded = false }: HowTotalProps): ReactElement {
  const { fmt } = useApp()
  return (
    <Item>
      <Row
        title={<b className="font-semibold">{title}</b>}
        value={
          <b className="num font-semibold text-label">
            {isRounded && '≈ '}
            {fmt.energy(kcal)}
          </b>
        }
      />
    </Item>
  )
}

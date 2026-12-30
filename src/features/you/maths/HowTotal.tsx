import type { ReactElement } from 'react'
import { Item, Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface HowTotalProps {
  title: string
  kcal: number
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

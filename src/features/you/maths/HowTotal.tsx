import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface HowTotalProps {
  title: string
  kcal: number
}

export function HowTotal({ title, kcal }: HowTotalProps): ReactElement {
  const { fmt } = useApp()
  return (
    <Row
      title={<b className="font-semibold">{title}</b>}
      value={<b className="num font-semibold text-label">{fmt.energy(kcal)}</b>}
    />
  )
}

import type { ReactElement } from 'react'
import { Row } from '@/components/ui'

interface ShareTotalProps {
  title: string
  total: number
  onClick?: () => void
}

export function ShareTotal({ title, total, onClick }: ShareTotalProps): ReactElement {
  return (
    <Row
      title={title}
      value={<span className={total === 100 ? 'num' : 'num text-danger'}>{total} %</span>}
      chevron={!!onClick}
      onClick={onClick}
    />
  )
}

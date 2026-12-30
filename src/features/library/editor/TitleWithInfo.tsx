import type { ReactElement } from 'react'
import { Info } from '@/components/ui'

interface TitleWithInfoProps {
  title: string
  about: string
}

export function TitleWithInfo({ title, about }: TitleWithInfoProps): ReactElement {
  return (
    <span className="flex items-center gap-2">
      {title}
      <Info title={title}>{about}</Info>
    </span>
  )
}

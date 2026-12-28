'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { NutrientsValue } from './NutrientsValue'
import { WaistValue } from './WaistValue'

// Each with the one fact worth knowing before opening it.
const LINKS = {
  nutrients: { href: '/nutrients', value: <NutrientsValue /> },
  body: { href: '/body', value: <WaistValue /> },
  intake: { href: '/progress/intake', value: undefined },
} as const

export type LinkId = keyof typeof LINKS

interface LinksProps {
  ids: LinkId[]
}

export function Links({ ids }: LinksProps): ReactElement | null {
  const { t } = useApp()
  if (!ids.length) return null
  return (
    <div className="sect-b">
      {ids.map((id) => (
        <Row key={id} href={LINKS[id].href} title={t(`progress.link.${id}`)} value={LINKS[id].value} chevron />
      ))}
    </div>
  )
}

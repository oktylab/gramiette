import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

const NEW = [
  { href: '/contribute', icon: 'apple', name: 'library.food.new' },
  { href: '/recipes/new', icon: 'bowl', name: 'library.recipe.new' },
] as const

// The two things a person can make, each a tap away.
export function NewTiles(): ReactElement {
  const { t } = useApp()
  return (
    <div className="lib-new">
      {NEW.map(({ href, icon, name }) => (
        <Link key={href} href={href} className="card tap">
          <Icon name={icon} />
          {t(name)}
        </Link>
      ))}
    </div>
  )
}

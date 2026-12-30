import type { ReactElement } from 'react'
import { Icon, PageLink } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

const NEW = [
  { href: '/contribute', icon: 'apple', name: 'library.food.new' },
  { href: '/recipes/new', icon: 'bowl', name: 'library.recipe.new' },
] as const

export function NewTiles(): ReactElement {
  const { t } = useApp()
  return (
    <div className="lib-new">
      {NEW.map(({ href, icon, name }) => (
        <PageLink key={href} href={href} className="btn">
          <Icon name={icon} />
          {t(name)}
        </PageLink>
      ))}
    </div>
  )
}

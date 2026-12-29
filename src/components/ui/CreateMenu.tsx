import type { ReactElement } from 'react'
import { Menu } from './Menu'
import type { MenuItem } from './MenuEntry'
import { RowContent } from './RowContent'

interface CreateMenuProps {
  title: string
  items: MenuItem[]
}

// The first row over a list that holds things of more than one kind: it asks which.
export function CreateMenu({ title, items }: CreateMenuProps): ReactElement {
  return (
    <div className="sect-b mb-[var(--gap)]">
      <Menu items={items} label={title} className="lrow has-i tap">
        <RowContent icon="plus" title={title} />
      </Menu>
    </div>
  )
}

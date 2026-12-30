import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'

// Where the map will be, until the phone says for the first time where it is.
export function Looking(): ReactElement {
  return (
    <div className="act-looking">
      <Icon name="gps" />
    </div>
  )
}

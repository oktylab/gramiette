'use client'
import type { ReactElement } from 'react'
import { Waits } from '@/components/ui'
import { NowView } from './NowView'
import { SavedView } from './saved/SavedView'
import { useQuery } from '@/page/address/useQuery'

// One screen with three moments: ready to start, going on, and one that was done, which stands in the address.
export function ActivityScreen(): ReactElement {
  const id = useQuery().get('id')
  if (!id)
    return (
      <Waits key="now" name="activity">
        <NowView />
      </Waits>
    )
  return (
    <Waits key="saved" name="activity.saved">
      <SavedView key={id} id={id} />
    </Waits>
  )
}

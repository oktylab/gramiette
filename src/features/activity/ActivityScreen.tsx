'use client'
import type { ReactElement } from 'react'
import { Waits } from '@/components/ui'
import { NowView } from '@/features/activity/now/NowView'
import { SavedView } from '@/features/activity/saved/SavedView'
import { useQuery } from '@/page/address/useQuery'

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

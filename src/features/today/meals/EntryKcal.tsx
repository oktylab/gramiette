import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import type { Entry } from '@/contracts/diaryEntries'
import { useApp } from '@/page/app/useApp'

interface EntryKcalProps {
  entry: Entry
}

export function EntryKcal({ entry: { nutrients, nutrientFlags, estimated } }: EntryKcalProps): ReactElement {
  const { fmt } = useApp()
  const { energy } = nutrients
  if (energy === undefined) return <>?</>
  const text = `${estimated ? '~' : ''}${fmt.energyNum(energy)}`
  return <LeastText text={text} isLeast={nutrientFlags.energy === 'partial'} />
}

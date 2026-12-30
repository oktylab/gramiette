import type { ActivityLine } from '@/contracts/activities'
import type { WayText } from '@/page/format/wayText'

// The one number a list shows of an activity.
export function resultText({ distanceM }: Pick<ActivityLine, 'distanceM'>, way: WayText): string {
  const { value, unit } = way.far(distanceM)
  return `${value} ${unit}`
}

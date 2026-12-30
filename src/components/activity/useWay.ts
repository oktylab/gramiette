import { useApp } from '@/page/app/useApp'
import { wayText, type WayText } from '@/page/format/wayText'

export function useWay(): WayText {
  const { user, fmt } = useApp()
  return wayText(user.unitSystem, fmt.num)
}

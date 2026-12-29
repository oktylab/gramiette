import { useApp } from '@/page/app/useApp'
import { type WayText, wayText } from '@/page/format/wayText'

export function useWay(): WayText {
  const { user, fmt } = useApp()
  return wayText(user.unitSystem, fmt.num)
}

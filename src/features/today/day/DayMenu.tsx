import type { ReactElement } from 'react'
import { Menu } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import type { MacroTargets } from '@/domain/targets'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { shareText } from '@/page/native/files/shareText'
import { dayText } from './dayText'
import type { Open } from '@/features/today/opened'
import { hasFood } from './hasFood'

interface DayMenuProps {
  day: DiaryDay | undefined
  targets: MacroTargets | null
  onOpen: Open
}

export function DayMenu({ day, targets, onOpen }: DayMenuProps): ReactElement {
  const { t, fmt } = useApp()
  async function share(shown: DiaryDay): Promise<void> {
    const title = fmt.date(shown.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const done = await shareText(title, dayText({ title, day: shown, targets }, t, fmt))
    if (done !== 'shared')
      toast(t(done === 'copied' ? 'library.copied' : 'common.copyFailed'), { bad: done === 'failed' })
  }
  return (
    <Menu
      className="iconbtn"
      label={t('today.menu')}
      items={[
        { icon: 'note', label: t('today.menu.day'), onClick: () => onOpen({ is: 'day' }) },
        hasFood(day) && { icon: 'share', label: t('today.menu.share'), onClick: () => void share(day) },
        'line',
        { icon: 'sliders', label: t('today.menu.edit'), onClick: () => onOpen({ is: 'edit' }) },
      ]}
    />
  )
}

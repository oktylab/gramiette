import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { DayTag } from '@/domain/dayInfo'
import { useApp } from '@/page/app/useApp'

const TAG_ICONS: Record<DayTag, string> = {
  salty: 'salt',
  alcohol: 'wine',
  travel: 'plane',
  sick: 'thermometer',
  period: 'drop',
  hardTraining: 'barbell',
  poorSleep: 'moon',
  constipated: 'paper',
  lifeChange: 'signpost',
}

interface DayTagsProps {
  label: string
  tags: DayTag[]
  chosen: DayTag[]
  onToggle: (tag: DayTag) => void
}

export function DayTags({ label, tags, chosen, onToggle }: DayTagsProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="day-tags" role="group" aria-label={label}>
      {tags.map((tag) => (
        <button key={tag} type="button" aria-pressed={chosen.includes(tag)} onClick={() => onToggle(tag)}>
          <Icon name={TAG_ICONS[tag]} />
          {t(`today.tag.${tag}`)}
        </button>
      ))}
    </div>
  )
}

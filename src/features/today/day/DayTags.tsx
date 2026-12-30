import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { DayTag } from '@/domain/dayInfo'
import { useApp } from '@/page/app/useApp'
import { TAG_ICONS } from './DayTags.const'

interface DayTagsProps {
  label: string
  tags: DayTag[]
  chosen: DayTag[]
  onToggle: (tag: DayTag) => void
}

// What can be unusual about a day. Any number of them can be true at once.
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

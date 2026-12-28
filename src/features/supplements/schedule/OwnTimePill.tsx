'use client'
import type { ReactElement } from 'react'
import { Icon, openPicker } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface OwnTimePillProps {
  /** HH:MM */
  onTime: (time: string) => void
}

export function OwnTimePill({ onTime }: OwnTimePillProps): ReactElement {
  const { t } = useApp()
  return (
    <label className="pill-date">
      <Icon name="clock" />
      {t('supplements.ownTime')}
      {/* the phone's own clock reports every turn of it, so the time counts once it closes */}
      <input
        type="time"
        aria-label={t('supplements.ownTime')}
        defaultValue=""
        onBlur={({ target }) => {
          if (target.value) onTime(target.value)
          target.value = ''
        }}
        onClick={({ currentTarget }) => openPicker(currentTarget)}
      />
    </label>
  )
}

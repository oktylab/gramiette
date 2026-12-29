import type { T } from '@/i18n'
import type { useBackupProblem } from '@/page/native/files/autoBackup'

export interface News {
  id: string
  icon: string
  text: string
  /** where it is answered; the check-in opens over the page instead */
  href: string | null
}

export interface Facts {
  today: string
  backup: ReturnType<typeof useBackupProblem>
  isCheckInDue: boolean
}

// The first is the one that is shown; a closed one makes room for the next.
export function newsOf({ today, backup, isCheckInDue }: Facts, t: T): News[] {
  const news: News[] = []
  if (backup) {
    const text = t(`today.status.backup.${backup}`)
    news.push({ id: `backup:${backup}:${today}`, icon: 'warning', text, href: '/settings/data' })
  }
  if (isCheckInDue) {
    news.push({
      id: `checkin:${today}`,
      icon: 'calendarCheck',
      text: t('today.status.checkin'),
      href: null,
    })
  }
  return news
}

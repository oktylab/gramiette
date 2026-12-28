import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

// Nothing for a meal without hours of its own.
export function MealHours({ span }: { span: { from: string; to: string } | undefined }): ReactElement | null {
  const { t, fmt } = useApp()
  if (!span || span.from === span.to) return null
  const clock = (time: string): string => fmt.time(`2026-01-01T${time}:00`)
  return <span className="num">{t('you.meals.span', { from: clock(span.from), to: clock(span.to) })}</span>
}

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { MouseEvent, ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function AddButton({ path }: { path: string }): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  // On Today it adds to the day that is shown, which only the address knows.
  function addToShownDay(event: MouseEvent): void {
    const date = path === '/' && new URLSearchParams(window.location.search).get('date')
    if (!date) return
    event.preventDefault()
    router.push(`/add?date=${date}`)
  }
  return (
    <Link
      href="/add"
      className={path === '/activity' ? 'add-dot quiet' : 'add-dot'}
      aria-label={t('tab.add')}
      onClick={addToShownDay}
    >
      <Icon name="plus" />
    </Link>
  )
}

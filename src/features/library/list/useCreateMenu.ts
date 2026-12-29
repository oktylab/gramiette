import { useRouter } from 'next/navigation'
import type { MenuItem } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function useCreateMenu(): MenuItem[] {
  const { t } = useApp()
  const router = useRouter()
  return [
    { label: t('library.food'), icon: 'apple', onClick: () => router.push('/contribute') },
    { label: t('library.recipe'), icon: 'bowl', onClick: () => router.push('/recipes/new') },
  ]
}

import type { ReactNode } from 'react'
import { PAGE_IDS } from '@/features/you/settings/pageList'
import { SettingsScreen } from '@/features/you/SettingsScreen'

interface Id {
  page: string
}

export const dynamicParams = false

export const generateStaticParams = (): Id[] => PAGE_IDS.map((page) => ({ page }))

export default async function Page({ params }: { params: Promise<Id> }): Promise<ReactNode> {
  return <SettingsScreen page={(await params).page} />
}

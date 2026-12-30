import type { ComponentType } from 'react'
import { ScreenTable } from '@/components/shell/pages/ScreenTable'
import { whole } from '@/components/shell/pages/whole'
import { ActivityScreen } from '@/features/activity/ActivityScreen'
import { ProgressScreen } from '@/features/progress/ProgressScreen'
import { TodayScreen } from '@/features/today/TodayScreen'
import { YouScreen } from '@/features/you/YouScreen'
import type { TabRoot } from '@/page/gestures/pages/tabs'

export const TABS: Record<TabRoot, ComponentType> = {
  '/': TodayScreen,
  '/activity': ActivityScreen,
  '/progress': ProgressScreen,
  '/you': YouScreen,
}

export const TABLE = new ScreenTable({
  '/about': async () => {
    const { SettingsScreen } = await import('@/features/you/SettingsScreen')
    return () => <SettingsScreen page="help" />
  },
  '/add': async () => whole((await import('@/features/add/AddScreen')).AddScreen),
  '/body': async () => whole((await import('@/features/progress/BodyScreen')).BodyScreen),
  '/contribute': async () => whole((await import('@/features/add/ContributeScreen')).ContributeScreen),
  '/library': async () => whole((await import('@/features/library/LibraryScreen')).LibraryScreen),
  '/nutrients': async () => whole((await import('@/features/progress/NutrientsScreen')).NutrientsScreen),
  '/nutrients/*': async () => {
    const { NutrientScreen } = await import('@/features/progress/NutrientScreen')
    return (code) => <NutrientScreen code={code} />
  },
  '/progress/checkin': async () => whole((await import('@/features/progress/CheckinScreen')).CheckinScreen),
  '/progress/drinks': async () => whole((await import('@/features/progress/DrinksScreen')).DrinksScreen),
  '/recipes/*': async () => whole((await import('@/features/library/RecipeScreen')).RecipeScreen),
  '/scan': async () => whole((await import('@/features/add/ScanScreen')).ScanScreen),
  '/settings': async () => whole((await import('@/features/you/YouScreen')).YouScreen),
  '/settings/*': async () => {
    const { SettingsScreen } = await import('@/features/you/SettingsScreen')
    return (page) => <SettingsScreen page={page} />
  },
  '/wiki': async () => whole((await import('@/features/wiki/WikiScreen')).WikiScreen),
  '/wiki/*': async () => {
    const { ArticleScreen } = await import('@/features/wiki/ArticleScreen')
    return (slug) => <ArticleScreen slug={slug} />
  },
  '/wiki/sources': async () => whole((await import('@/features/wiki/SourcesScreen')).SourcesScreen),
})

import { ScreenTable } from '@/components/shell/pages/ScreenTable'
import { whole } from '@/components/shell/pages/whole'
import { ActivityScreen } from '@/features/activity/ActivityScreen'
import { ProgressScreen } from '@/features/progress/overview/ProgressScreen'
import { Today } from '@/features/today/Today'
import { YouScreen } from '@/features/you/YouScreen'

// The four places of the bar stay open once visited, so they are named here and not only by their own route: the page of
// a route is thrown away as soon as another one is shown.
export const TABS = { '/': Today, '/activity': ActivityScreen, '/progress': ProgressScreen, '/you': YouScreen }

// Every page beside those of the bar, once more: the folders here are for whoever opens the app at an address, this is
// for going from page to page inside of it.
export const TABLE = new ScreenTable({
  '/about': async () => {
    const { SettingsScreen } = await import('@/features/you/SettingsScreen')
    return () => <SettingsScreen page="help" />
  },
  '/add': async () => whole((await import('@/features/food/add/AddPage')).AddPage),
  '/body': async () => whole((await import('@/features/progress/body/BodyScreen')).BodyScreen),
  '/contribute': async () => whole((await import('@/features/food/contribute/ContributeScreen')).ContributeScreen),
  '/library': async () => whole((await import('@/features/library/list/LibraryScreen')).LibraryScreen),
  '/nutrients': async () =>
    whole((await import('@/features/progress/nutrients/report/NutrientsScreen')).NutrientsScreen),
  '/nutrients/*': async () => {
    const { NutrientScreen } = await import('@/features/progress/nutrients/detail/NutrientScreen')
    return (code) => <NutrientScreen code={code} />
  },
  '/progress/checkin': async () => whole((await import('@/features/progress/checkin/CheckinScreen')).CheckinScreen),
  '/progress/drinks': async () => whole((await import('@/features/progress/drinks/DrinksScreen')).DrinksScreen),
  '/recipes/*': async () => whole((await import('@/features/library/recipe/RecipeScreen')).RecipeScreen),
  '/scan': async () => whole((await import('@/features/food/scan/ScanScreen')).ScanScreen),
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

import { type ComponentType, createElement } from 'react'
import { ActivityScreen } from '@/frontend/features/activity/screens/ActivityScreen'
import { ProgressScreen } from '@/frontend/features/progress/screens/ProgressScreen'
import { TodayScreen } from '@/frontend/features/today/screens/TodayScreen'
import { YouScreen } from '@/frontend/features/you/screens/YouScreen'
import type { ShellDrawScreen, ShellScreens } from './ShellScreenTable'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shellScreens(): ShellScreens {
  return {
    tabs: { '/': TodayScreen, '/activity': ActivityScreen, '/progress': ProgressScreen, '/you': YouScreen },
    pages: {
      '/add': async () => whole((await import('@/frontend/features/add/screens/AddScreen')).AddScreen),
      '/body': async () =>
        whole((await import('@/frontend/features/progress/screens/ProgressBodyScreen')).ProgressBodyScreen),
      '/contribute': async () =>
        whole((await import('@/frontend/features/add/screens/AddContributeScreen')).AddContributeScreen),
      '/library': async () => whole((await import('@/frontend/features/library/screens/LibraryScreen')).LibraryScreen),
      '/nutrients': async () =>
        whole((await import('@/frontend/features/progress/screens/ProgressNutrientsScreen')).ProgressNutrientsScreen),
      '/nutrients/*': async () => {
        const { ProgressNutrientScreen } = await import('@/frontend/features/progress/screens/ProgressNutrientScreen')
        return (code) => createElement(ProgressNutrientScreen, { code })
      },
      '/progress/checkin': async () =>
        whole((await import('@/frontend/features/progress/screens/ProgressCheckinScreen')).ProgressCheckinScreen),
      '/progress/drinks': async () =>
        whole((await import('@/frontend/features/progress/screens/ProgressDrinksScreen')).ProgressDrinksScreen),
      '/recipes/*': async () =>
        whole((await import('@/frontend/features/library/screens/LibraryRecipeScreen')).LibraryRecipeScreen),
      '/scan': async () => whole((await import('@/frontend/features/add/screens/AddScanScreen')).AddScanScreen),
      '/settings/*': async () => {
        const { YouSettingsScreen } = await import('@/frontend/features/you/screens/YouSettingsScreen')
        return (page) => createElement(YouSettingsScreen, { page })
      },
      '/wiki': async () => whole((await import('@/frontend/features/wiki/screens/WikiScreen')).WikiScreen),
      '/wiki/*': async () => {
        const { WikiArticleScreen } = await import('@/frontend/features/wiki/screens/WikiArticleScreen')
        return (slug) => createElement(WikiArticleScreen, { slug })
      },
      '/wiki/sources': async () =>
        whole((await import('@/frontend/features/wiki/screens/WikiSourcesScreen')).WikiSourcesScreen),
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function whole(Screen: ComponentType): ShellDrawScreen {
  return function drawWhole() {
    return createElement(Screen)
  }
}

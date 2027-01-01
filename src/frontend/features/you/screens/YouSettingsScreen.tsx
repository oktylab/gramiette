'use client'
import type { ComponentType, ReactElement } from 'react'
import { YouBodyPage } from '@/frontend/features/you/components/pages/YouBodyPage'
import { YouDataPage } from '@/frontend/features/you/components/pages/YouDataPage'
import { YouAllergensPage } from '@/frontend/features/you/components/pages/YouAllergensPage'
import { YouDeveloperPage } from '@/frontend/features/you/components/pages/YouDeveloperPage'
import { YouFoodPage } from '@/frontend/features/you/components/pages/YouFoodPage'
import { YouSourcesPage } from '@/frontend/features/you/components/pages/YouSourcesPage'
import { YouGeneralPage } from '@/frontend/features/you/components/pages/YouGeneralPage'
import { YouHelpPage } from '@/frontend/features/you/components/pages/YouHelpPage'
import { YouLicencesPage } from '@/frontend/features/you/components/pages/YouLicencesPage'
import { YouLookPage } from '@/frontend/features/you/components/pages/YouLookPage'
import { YouMapsPage } from '@/frontend/features/you/components/pages/YouMapsPage'
import { YouHowPage } from '@/frontend/features/you/components/pages/YouHowPage'
import { YouMealsPage } from '@/frontend/features/you/components/pages/YouMealsPage'
import { YouHistoryPage } from '@/frontend/features/you/components/pages/YouHistoryPage'
import { YouPlanPage } from '@/frontend/features/you/components/pages/YouPlanPage'
import { YouRemindersPage } from '@/frontend/features/you/components/pages/YouRemindersPage'
import { YouSettingsPage } from '@/frontend/features/you/components/settings/YouSettingsPage'
import type { YouPage } from '@/frontend/features/you/config/youPages'
import { youPage } from '@/frontend/features/you/utils/settings/youPage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSettingsScreenProps {
  page: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSettingsScreen({ page }: YouSettingsScreenProps): ReactElement {
  const pages: Record<YouPage, ComponentType> = {
    plan: YouPlanPage,
    how: YouHowPage,
    history: YouHistoryPage,
    body: YouBodyPage,
    meals: YouMealsPage,
    notifications: YouRemindersPage,
    look: YouLookPage,
    general: YouGeneralPage,
    food: YouFoodPage,
    allergens: YouAllergensPage,
    sources: YouSourcesPage,
    data: YouDataPage,
    maps: YouMapsPage,
    developer: YouDeveloperPage,
    help: YouHelpPage,
    licences: YouLicencesPage,
  }
  const id = youPage(page)
  const Page = pages[id]
  return (
    <YouSettingsPage id={id}>
      <Page />
    </YouSettingsPage>
  )
}

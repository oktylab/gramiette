'use client'
import type { ComponentType, ReactElement } from 'react'
import { type PageId, pageOf } from './addresses'
import { ActivityPage } from './activity/ActivityPage'
import { BodyPage } from './body/BodyPage'
import { DataPage } from './data/DataPage'
import { AllergensPage } from './food/AllergensPage'
import { FoodPage } from './food/FoodPage'
import { SourcesPage } from './food/SourcesPage'
import { GeneralPage } from './general/GeneralPage'
import { HelpPage } from './help/HelpPage'
import { LicencesPage } from './help/LicencesPage'
import { HowPage } from './maths/HowPage'
import { MealsPage } from './meals/MealsPage'
import { RemindersPage } from './reminders/RemindersPage'
import { HistoryPage } from './plan/HistoryPage'
import { PlanPage } from './plan/PlanPage'

const SCREENS: Record<PageId, ComponentType> = {
  plan: PlanPage,
  how: HowPage,
  history: HistoryPage,
  body: BodyPage,
  meals: MealsPage,
  notifications: RemindersPage,
  activity: ActivityPage,
  general: GeneralPage,
  food: FoodPage,
  allergens: AllergensPage,
  sources: SourcesPage,
  data: DataPage,
  help: HelpPage,
  licences: LicencesPage,
}

export function SettingsScreen({ page }: { page: string }): ReactElement {
  const Screen = SCREENS[pageOf(page)]
  return <Screen />
}

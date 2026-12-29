import type { ComponentType } from 'react'
import type { PageId } from './addresses'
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
import { MapsPage } from './maps/MapsPage'
import { MealsPage } from './meals/MealsPage'
import { RemindersPage } from './reminders/RemindersPage'
import { HistoryPage } from './plan/HistoryPage'
import { PlanPage } from './plan/PlanPage'

export const SCREENS: Record<PageId, ComponentType> = {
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
  maps: MapsPage,
  help: HelpPage,
  licences: LicencesPage,
}

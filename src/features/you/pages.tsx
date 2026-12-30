import type { ComponentType } from 'react'
import { BodyPage } from '@/features/you/body/BodyPage'
import { DataPage } from '@/features/you/data/DataPage'
import { AllergensPage } from '@/features/you/food/AllergensPage'
import { FoodPage } from '@/features/you/food/FoodPage'
import { SourcesPage } from '@/features/you/food/SourcesPage'
import { GeneralPage } from '@/features/you/general/GeneralPage'
import { HelpPage } from '@/features/you/help/HelpPage'
import { LicencesPage } from '@/features/you/help/LicencesPage'
import { LookPage } from '@/features/you/look/LookPage'
import { MapsPage } from '@/features/you/maps/MapsPage'
import { HowPage } from '@/features/you/maths/HowPage'
import { MealsPage } from '@/features/you/meals/MealsPage'
import { HistoryPage } from '@/features/you/plan/HistoryPage'
import { PlanPage } from '@/features/you/plan/PlanPage'
import { RemindersPage } from '@/features/you/reminders/RemindersPage'
import type { PageId } from '@/features/you/settings/pageList'

export const SCREENS: Record<PageId, ComponentType> = {
  plan: PlanPage,
  how: HowPage,
  history: HistoryPage,
  body: BodyPage,
  meals: MealsPage,
  notifications: RemindersPage,
  look: LookPage,
  general: GeneralPage,
  food: FoodPage,
  allergens: AllergensPage,
  sources: SourcesPage,
  data: DataPage,
  maps: MapsPage,
  help: HelpPage,
  licences: LicencesPage,
}

'use client'
import type { ComponentType, ReactElement } from 'react'
import { type PageId, pageOf } from './addresses'
import { BodyPage } from './body/BodyPage'
import { DataPage } from './data/DataPage'
import { AllergensPage } from './food/AllergensPage'
import { FoodPage } from './food/FoodPage'
import { SourcesPage } from './food/SourcesPage'
import { GeneralPage } from './general/GeneralPage'
import { GoalPage } from './goal/GoalPage'
import { HelpPage } from './help/HelpPage'
import { LicencesPage } from './help/LicencesPage'
import { HowPage } from './maths/HowPage'
import { MathsPage } from './maths/MathsPage'
import { MealsPage } from './meals/MealsPage'
import { RemindersPage } from './reminders/RemindersPage'
import { HistoryPage } from './targets/HistoryPage'
import { TargetsPage } from './targets/TargetsPage'

const SCREENS: Record<PageId, ComponentType> = {
  goal: GoalPage,
  how: HowPage,
  maths: MathsPage,
  targets: TargetsPage,
  history: HistoryPage,
  body: BodyPage,
  meals: MealsPage,
  notifications: RemindersPage,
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

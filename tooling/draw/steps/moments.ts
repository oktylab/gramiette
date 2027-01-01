import { createElement as draw, Fragment, type FunctionComponent, type ReactElement } from 'react'
import { UiLater, UiWaiting } from '@/frontend/components/ui/index'
import { ActivityAreaSheet } from '@/frontend/features/activity/components/area/ActivityAreaSheet'
import { ActivityAreaTitle } from '@/frontend/features/activity/components/area/ActivityAreaTitle'
import { ActivityScreen } from '@/frontend/features/activity/screens/ActivityScreen'
import { AddFoodSheet } from '@/frontend/features/add/components/find/AddFoodSheet'
import { AddKeptList } from '@/frontend/features/add/components/list/AddKeptList'
import { AddContributeScreen } from '@/frontend/features/add/screens/AddContributeScreen'
import { LibraryRecipePane } from '@/frontend/features/library/components/list/LibraryRecipePane'
import { LibraryRecipeScreen } from '@/frontend/features/library/screens/LibraryRecipeScreen'
import { ProgressAveragesSheet } from '@/frontend/features/progress/components/averages/ProgressAveragesSheet'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { areaAround } from '@/frontend/utils/map/mapArea'
import type { Page } from './pages'
import { mapQueries } from '@/frontend/queries/mapQueries'
import { queryClient } from '@/frontend/queries/queryClient'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Area = Parameters<typeof ActivityAreaSheet>[0]['area']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Samples {
  recipe: string
  activity: string
  food: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function moments({ recipe, activity, food }: Samples): Page[] {
  const area = areaAround({ lat: 38.7139, lon: -9.1395 })
  queryClient.setQueryData(mapQueries.areaName(area).queryKey, 'Lisboa')
  const sizes = { streets: 6_200_000, houses: 9_400_000, hills: 1_100_000 }
  queryClient.setQueryData(mapQueries.areaSizes(area).queryKey, sizes)
  const at = { date: clockCalendar.localISO(), meal: 'lunch' } as const
  return [
    moment(`/activity?id=${activity}`, draw(ActivityScreen)),
    moment(`/contribute?copy=${food}`, draw(AddContributeScreen)),
    moment(`/recipes/${recipe}?edit=1`, draw(LibraryRecipeScreen), { id: recipe }),
    moment('/add#recent', draw(AddFoodSheet, { at, words: '' })),
    moment('/add#library', draw(Kept)),
    moment('/progress#averages', draw(UiLater, { children: draw(Averages) })),
    moment('/activity#area', draw(AreaPlace, { area })),
    moment('/library#recipe', draw(Pane, { recipe })),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const moment = (path: string, page: ReactElement, params: Record<string, string> = {}): Page => ({
  page,
  address: { path, params },
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const waits = (children: ReactElement): ReactElement => draw(UiWaiting, { children })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Averages: FunctionComponent = () =>
  draw(ProgressAveragesSheet, { history: useProgressHistory(useProgressRange().finished), onClose: () => undefined })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Pane: FunctionComponent<{ recipe: string }> = ({ recipe }) =>
  waits(draw(LibraryRecipePane, { id: recipe, onGone: () => undefined }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const AreaPlace: FunctionComponent<{ area: Area }> = ({ area }) => {
  const title = waits(draw(ActivityAreaTitle, { area }))
  return draw(Fragment, null, title, draw(ActivityAreaSheet, { area, onClose: () => undefined }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Kept: FunctionComponent = () => waits(draw(AddKeptList, { items: useFoodItems(), rowsOf: () => () => ({}) }))

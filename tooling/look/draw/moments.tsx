import type { ReactElement } from 'react'
import { useItems } from '../../../src/components/food'
import { Later, Waits } from '../../../src/components/ui'
import { ActivityScreen } from '../../../src/features/activity/ActivityScreen'
import { AreaSheet } from '../../../src/features/activity/map/area/card/AreaSheet'
import { AreaTitle } from '../../../src/features/activity/map/area/card/AreaTitle'
import { AddFoods } from '../../../src/features/food/add/AddFoods'
import { KeptList } from '../../../src/features/food/add/list/KeptList'
import { ContributeScreen } from '../../../src/features/food/contribute/ContributeScreen'
import { RecipeScreen } from '../../../src/features/library/recipe/RecipeScreen'
import { RecipePane } from '../../../src/features/library/list/RecipePane'
import { useRange } from '../../../src/features/progress/range/useRange'
import { useHistory } from '../../../src/features/progress/data/useHistory'
import { AveragesSheet } from '../../../src/features/progress/overview/averages/AveragesSheet'
import { localISO } from '../../../src/page/format/days'
import { areaAround } from '../../../src/page/map/offline/area'
import { areaNames } from '../../../src/page/map/offline/known/areaNames'
import { areaSizes } from '../../../src/page/map/offline/known/areaSizes'
import type { Page } from './pages'

const nothing = (): void => undefined
const AREA = areaAround({ lat: 38.7139, lon: -9.1395 })

export interface Samples {
  /** of a recipe, which is what stands in an address */
  id: string
  activity: string
  food: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a page shows only at a certain address, or after a tap: whatever has places with a name that no page has by itself.
export function moments({ id, activity, food }: Samples): Page[] {
  const params = { id }
  areaNames.keep(AREA, 'Lisboa')
  areaSizes.keep(AREA, { streets: 6_200_000, houses: 9_400_000, hills: 1_100_000 })
  return [
    { page: <ActivityScreen />, address: { path: `/activity?id=${activity}`, params: {} } },
    { page: <ContributeScreen />, address: { path: `/contribute?copy=${food}`, params: {} } },
    { page: <RecipeScreen />, address: { path: `/recipes/${id}?edit=1`, params } },
    {
      page: <AddFoods at={{ date: localISO(), meal: 'lunch' }} words="" />,
      address: { path: '/add#recent', params: {} },
    },
    { page: <Kept />, address: { path: '/add#library', params: {} } },
    {
      page: (
        <Later>
          <Averages />
        </Later>
      ),
      address: { path: '/progress#averages', params: {} },
    },
    { page: <Place />, address: { path: '/activity#area', params: {} } },
    { page: <Pane id={id} />, address: { path: '/library#recipe', params: {} } },
  ]
}

function Averages(): ReactElement {
  return <AveragesSheet history={useHistory(useRange().finished)} onClose={nothing} />
}

function Pane({ id }: { id: string }): ReactElement {
  return (
    <Waits name="library.recipe">
      <RecipePane id={id} onGone={nothing} />
    </Waits>
  )
}

// The title of a sheet is not drawn with it.
function Place(): ReactElement {
  return (
    <>
      <Waits name="activity.area.name">
        <AreaTitle area={AREA} />
      </Waits>
      <AreaSheet area={AREA} onClose={nothing} />
    </>
  )
}

function Kept(): ReactElement {
  const items = useItems()
  return (
    <Waits name="add.library">
      <KeptList items={items} rowsOf={() => () => ({})} />
    </Waits>
  )
}

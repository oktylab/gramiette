import type { ReactElement } from 'react'
import { useItems } from '../../../src/components/food'
import { Later, Waits } from '../../../src/components/ui'
import { ActivityScreen } from '../../../src/features/activity/ActivityScreen'
import { AddFoods } from '../../../src/features/food/add/AddFoods'
import { KeptList } from '../../../src/features/food/add/list/KeptList'
import { ContributeScreen } from '../../../src/features/food/contribute/ContributeScreen'
import { RecipeScreen } from '../../../src/features/library/recipe/RecipeScreen'
import { RecipePane } from '../../../src/features/library/list/RecipePane'
import { useRange } from '../../../src/features/progress/range/useRange'
import { useHistory } from '../../../src/features/progress/data/useHistory'
import { AveragesSheet } from '../../../src/features/progress/overview/averages/AveragesSheet'
import { localISO } from '../../../src/page/format/days'
import type { Page } from './pages'

const nothing = (): void => undefined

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

function Kept(): ReactElement {
  const items = useItems()
  return (
    <Waits name="add.library">
      <KeptList items={items} rowsOf={() => () => ({})} />
    </Waits>
  )
}

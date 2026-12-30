import type { ReactElement } from 'react'
import { useItems } from '../../../src/components/food/item/useItems'
import { Later, Waits } from '../../../src/components/ui/index'
import { ActivityScreen } from '../../../src/features/activity/ActivityScreen'
import { AreaSheet } from '../../../src/features/activity/area/AreaSheet'
import { AreaTitle } from '../../../src/features/activity/area/AreaTitle'
import { ContributeScreen } from '../../../src/features/add/ContributeScreen'
import { AddFoods } from '../../../src/features/add/find/AddFoods'
import { KeptList } from '../../../src/features/add/list/KeptList'
import { RecipePane } from '../../../src/features/library/list/RecipePane'
import { RecipeScreen } from '../../../src/features/library/RecipeScreen'
import { AveragesSheet } from '../../../src/features/progress/averages/AveragesSheet'
import { useHistory } from '../../../src/features/progress/history/useHistory'
import { useRange } from '../../../src/features/progress/range/useRange'
import { areaAround } from '../../../src/page/atlas/offline/area'
import { areaNames } from '../../../src/page/atlas/offline/areaNames'
import { areaSizes } from '../../../src/page/atlas/offline/areaSizes'
import { localISO } from '../../../src/page/format/days'
import type { Page } from './pages'

const nothing = (): void => undefined

const AREA = areaAround({ lat: 38.7139, lon: -9.1395 })

export interface Samples {
  id: string
  activity: string
  food: string
}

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

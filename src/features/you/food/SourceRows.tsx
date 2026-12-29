import type { ReactElement } from 'react'
import { FOOD_SOURCE_LIST } from '@/config/foodSources'
import { SourceRow } from './SourceRow'
import type { FoodSources } from './useFoodSources'

interface SourceRowsProps extends FoodSources {
  /** the tables of one country, or those of the whole world */
  ofCountry: boolean
}

export function SourceRows({ ofCountry, isOn, turn }: SourceRowsProps): ReactElement {
  const sources = FOOD_SOURCE_LIST.filter(({ country }) => !!country === ofCountry)
  return (
    <>
      {sources.map((source) => (
        <SourceRow key={source.id} source={source} checked={isOn(source)} onChange={(on) => void turn(source, on)} />
      ))}
    </>
  )
}

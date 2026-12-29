import type { FoodList } from './filter/foodLists'
import type { OnlineFoods } from './online/useOnlineFoods'
import type { FoodSearch } from './useFoodSearch'

type Online = FoodSearch['online']

export const onlineOf = (tab: FoodList, { isAsking, error, retry }: OnlineFoods): Online =>
  tab === 'products' ? { busy: isAsking, error, retry } : { busy: false, error: null, retry }

import type { z } from 'zod'
import { foods } from '@/contracts/foods'
import { useData } from '@/page/api/useData'
import { MOST } from './useDeleted.const'

export const useDeleted = (): z.output<typeof foods.list.answer> =>
  useData(foods.list, { query: { archived: 'true', pageSize: MOST } })

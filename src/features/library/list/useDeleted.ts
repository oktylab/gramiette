import type { z } from 'zod'
import { foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'
import { MOST } from './useDeleted.const'

export const useDeleted = (): AnswerState<z.output<typeof foods.list.answer>> =>
  useAnswer(foods.list, { query: { archived: 'true', pageSize: MOST } })

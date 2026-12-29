import type { z } from 'zod'
import { foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import type { AnswerState } from '@/page/api/useAnswerAt'

const MOST = 50

export const useDeleted = (): AnswerState<z.output<typeof foods.list.answer>> =>
  useAnswer(foods.list, { query: { archived: 'true', pageSize: MOST } })

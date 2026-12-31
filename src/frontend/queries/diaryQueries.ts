import { queryOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import { days } from '@/shared/schemas/diary/days'
import { diary } from '@/shared/schemas/diary/diary'
import { history } from '@/shared/schemas/diary/history'
import { loggedFoods } from '@/shared/schemas/diary/loggedFoods'
import { rings } from '@/shared/schemas/diary/rings'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const diaryQueries = {
  day: (date: string) =>
    queryOptions({ queryKey: ['diary', 'get', date], queryFn: () => ask(diary.get, { params: { date } }) }),
  average: (date: string, meal: string) =>
    queryOptions({
      queryKey: ['diary', 'average', date, meal],
      queryFn: () => ask(diary.average, { params: { date }, query: { meal } }),
    }),
  companions: (date: string) =>
    queryOptions({
      queryKey: ['diary', 'companions', date],
      queryFn: () => ask(diary.companions, { params: { date } }),
    }),
  days: (span: Sent<typeof days.list>['query']) =>
    queryOptions({ queryKey: ['days', 'list', span], queryFn: () => ask(days.list, { query: span }) }),
  history: (span: Sent<typeof history.get>['query']) =>
    queryOptions({ queryKey: ['history', 'get', span], queryFn: () => ask(history.get, { query: span }) }),
  start: () => queryOptions({ queryKey: ['history', 'start'], queryFn: () => ask(history.start, {}) }),
  rings: (span: Sent<typeof rings.list>['query']) =>
    queryOptions({ queryKey: ['rings', 'list', span], queryFn: () => ask(rings.list, { query: span }) }),
  recentFoods: () => queryOptions({ queryKey: ['loggedFoods', 'recent'], queryFn: () => ask(loggedFoods.recent, {}) }),
  frequentFoods: (asked: Sent<typeof loggedFoods.frequent>['query']) =>
    queryOptions({
      queryKey: ['loggedFoods', 'frequent', asked],
      queryFn: () => ask(loggedFoods.frequent, { query: asked }),
    }),
  amounts: (id: string) =>
    queryOptions({
      queryKey: ['loggedFoods', 'amounts', id],
      queryFn: () => ask(loggedFoods.amounts, { params: { id } }),
    }),
}

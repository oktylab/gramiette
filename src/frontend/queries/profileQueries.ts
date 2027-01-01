import { queryOptions } from '@tanstack/react-query'
import type { CsvKind } from '@/shared/enums/dataFiles'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { profile } from '@/shared/schemas/profile/profile'
import { ask } from '@/frontend/services/api/apiRequest'
import { QUERY_KINDS } from '@/frontend/config/query/queryKinds'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const profileQueries = {
  get: () => queryOptions({ queryKey: ['profile', 'get'], queryFn: () => ask(profile.get, {}), ...QUERY_KINDS.kept }),
  filledDays: (kind: CsvKind) =>
    queryOptions({ queryKey: ['dataFiles', 'days', kind], queryFn: () => ask(dataFiles.days, { query: { kind } }) }),
}

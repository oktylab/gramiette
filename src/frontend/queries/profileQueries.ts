import { queryOptions } from '@tanstack/react-query'
import { profile } from '@/shared/schemas/profile/profile'
import { ask } from '@/frontend/services/api/apiRequest'
import { QUERY_KINDS } from '@/frontend/config/query/queryKinds'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const profileQueries = {
  get: () => queryOptions({ queryKey: ['profile', 'get'], queryFn: () => ask(profile.get, {}), ...QUERY_KINDS.kept }),
}

import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { log } from '@/shared/core/Log'
import { translator } from '@/shared/i18n/language/translator'
import { deviceLocale } from '@/shared/utils/locales'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { queryRefresh } from '@/frontend/services/query/queryRefresh'
import { profileQueries } from './profileQueries'
import { QUERY_KINDS } from '@/frontend/config/query/queryKinds'
import { queryIsLast } from '@/frontend/services/query/queryIsLast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: QUERY_KINDS.usual,
    mutations: { networkMode: 'always' },
  },
  queryCache: new QueryCache({ onError: (error) => log.note('broken', 'query', { failed: error }) }),
  mutationCache: new MutationCache({
    onError: (error, _sent, _shown, { meta }, { client }) => {
      log.note('broken', 'change', { failed: error })
      if (meta?.isQuiet) return
      const user = client.getQueryData(profileQueries.get().queryKey)?.item
      noticeToasts.show(apiErrorText(error, translator(user?.locale ?? deviceLocale())), { bad: true })
    },
    onSettled: (_answer, _error, _sent, _shown, { meta, options: { mutationKey } }, { client }) => {
      const isLast = !mutationKey || queryIsLast(client, mutationKey)
      if (isLast && meta?.invalidates) void queryRefresh(client, meta.invalidates)
    },
  }),
})

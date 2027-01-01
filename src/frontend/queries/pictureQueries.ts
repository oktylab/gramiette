import { queryOptions } from '@tanstack/react-query'
import { QUERY_KINDS } from '@/frontend/config/query/queryKinds'
import type { UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { uiEmojiFilm } from '@/frontend/services/ui/uiEmojiFilm'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const pictureQueries = {
  film: (name: UiEmoji) =>
    queryOptions({ queryKey: ['pictures', 'film', name], queryFn: () => uiEmojiFilm(name), ...QUERY_KINDS.fixed }),
}

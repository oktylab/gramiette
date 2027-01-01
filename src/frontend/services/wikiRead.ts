import { ApiError } from '@/frontend/services/api/ApiError'
import { Wiki } from '@/frontend/schemas/wiki'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function wikiRead(language: string): Promise<Wiki> {
  const answer = await fetch(`/wiki/${language}.json`)
  if (!answer.ok) throw new ApiError(answer.status, 'unreachable', `wiki ${language}`)
  return Wiki.parse(await answer.json())
}

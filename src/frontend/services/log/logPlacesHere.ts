import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { logPhonePlaces } from './LogPhonePlaces'
import type { LogPlaces } from './logPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function logPlacesHere(): Promise<LogPlaces> {
  if (hasPlugin('Log')) return logPhonePlaces
  const { logBrowserPlaces } = await import('./LogBrowserPlaces')
  return logBrowserPlaces
}

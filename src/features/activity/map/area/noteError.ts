import { NOT_DOWNLOADED } from '@/page/map/tiles/tileStore'

// A place that is not downloaded is no mistake: the map goes on with the view from far.
export function noteError({ error }: { error: { message: string } }): void {
  if (!error.message.includes(NOT_DOWNLOADED)) console.error(error.message)
}

import { unzip } from '@/page/files/unzip'
import type { FileRoute } from '@/rules/routes/FileRoute'
import { gpxRoutes } from '@/rules/routes/gpxRoutes'

// One file, or a zip file with many of them. Null for another one.
export async function readGpx(file: Blob): Promise<FileRoute[] | null> {
  const files = (await unzip(file))?.filter(({ name }) => name.toLowerCase().endsWith('.gpx')) ?? [file]
  const routes: FileRoute[] = []
  for (const one of files) routes.push(...(gpxRoutes(await one.text()) ?? []))
  return routes.length ? routes : null
}

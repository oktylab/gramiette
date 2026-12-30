import { unzip } from '@/page/files/unzip'
import type { FileRoute } from '@/rules/routes/FileRoute'
import { FtbActivity, ftbRoute } from '@/rules/routes/ftbRoute'

const ACTIVITY = /(^|\/)workout_[^/]*\.json$/

// Null for another file.
export async function readFtb(file: Blob): Promise<FileRoute[] | null> {
  const files = (await unzip(file))?.filter(({ name }) => ACTIVITY.test(name))
  if (!files?.length) return null
  const routes: FileRoute[] = []
  // one after the other: a file with years in it would not fit in the memory of a phone at once
  for (const { text } of files) {
    const activity = FtbActivity.safeParse(JSON.parse(await text()))
    if (activity.success) routes.push(ftbRoute(activity.data))
  }
  return routes.length ? routes : null
}

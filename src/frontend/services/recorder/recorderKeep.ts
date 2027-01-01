import { ask } from '@/frontend/services/api/apiRequest'
import { RecordingPacks } from '@/shared/calculations/activity/recording/RecordingPacks'
import { recordings } from '@/shared/schemas/activity/recordings'
import { eachLine } from '@/shared/utils/eachLine'
import type { Bytes } from '@/shared/utils/packed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function recorderKeep(id: string, file: ReadableStream<Bytes>): Promise<void> {
  const packs = new RecordingPacks()
  await eachLine(file, packs.add)
  for (const [source, readings] of await packs.whole())
    await ask(recordings.save, { params: { id }, query: { source }, body: new Blob([readings]) })
}

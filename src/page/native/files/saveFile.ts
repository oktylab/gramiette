import { ApiError } from '@/page/api/ApiError'
import { engine } from '@/page/api/engine'
import { callNative, hasPlugin } from '@/page/native/native'
import { inPieces } from './inPieces'

// A browser reads the file after the click, so its address has to live a little longer.
const ADDRESS_LIVES_MS = 10_000

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The name the engine gives a file it answers.
export function fileNameIn(answer: Response): string | undefined {
  return /filename="([^"]+)"/.exec(answer.headers.get('content-disposition') ?? '')?.[1]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The share sheet of the phone takes the file, because a web view has no downloads of its own.
export async function saveFromApi(path: string, otherwiseName: string): Promise<void> {
  const answer = await engine.fetch(path)
  if (!answer.ok) throw new ApiError(answer.status, `http_${answer.status}`, answer.statusText)
  await saveFile(fileNameIn(answer) ?? otherwiseName, await answer.blob())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function saveFile(name: string, file: Blob): Promise<void> {
  if (!hasPlugin('Files')) return download(name, file)
  const [mime] = (file.type || 'application/octet-stream').split(';')
  await inPieces('Files', new Uint8Array(await file.arrayBuffer()))
  await callNative('Files', 'save', { name, mime })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function download(name: string, file: Blob): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), ADDRESS_LIVES_MS)
}

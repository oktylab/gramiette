import { ApiError } from '@/page/api/ApiError'
import { engine } from '@/page/api/engine'
import { callNative, hasPlugin } from '@/page/native/native'

// As many bytes as one call takes as single arguments.
const CHUNK = 0x8000
// A browser reads the file after the click, so its address has to live a little longer.
const ADDRESS_LIVES_MS = 10_000

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function base64(bytes: Uint8Array): string {
  let text = ''
  for (let at = 0; at < bytes.length; at += CHUNK) text += String.fromCharCode(...bytes.subarray(at, at + CHUNK))
  return btoa(text)
}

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
  const name = fileNameIn(answer) ?? otherwiseName
  if (!hasPlugin('Files')) return download(name, await answer.blob())
  const [mime] = (answer.headers.get('content-type') ?? 'application/octet-stream').split(';')
  await callNative('Files', 'save', { name, mime, data: base64(new Uint8Array(await answer.arrayBuffer())) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function download(name: string, file: Blob): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), ADDRESS_LIVES_MS)
}

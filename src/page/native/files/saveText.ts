import { callNative, hasPlugin } from '@/page/native/native'
import { base64, download } from './saveFile'

// A file the page wrote itself, handed to the share sheet of the phone or to the downloads of a browser.
export async function saveText(name: string, mime: string, text: string): Promise<void> {
  if (!hasPlugin('Files')) return download(name, new Blob([text], { type: mime }))
  await callNative('Files', 'save', { name, mime, data: base64(new TextEncoder().encode(text)) })
}

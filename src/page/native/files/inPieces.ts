import { callNative } from '@/page/native/native'
import { fileJob } from './FileJob'

// As many bytes as one call takes as single arguments.
const CHUNK = 0x8000
// Bytes, a multiple of 3, so that the pieces together are one base64 text.
const PIECE = 3 * 256 * 1024

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Gives a plugin the bytes of a file, piece by piece: a large one at once would make the app stand still.
export async function inPieces(plugin: 'Files' | 'Backup', bytes: Uint8Array): Promise<void> {
  await callNative(plugin, 'begin')
  for (let at = 0; at < bytes.length; at += PIECE) {
    await callNative(plugin, 'append', { data: base64(bytes.subarray(at, at + PIECE)) })
    fileJob.taken(Math.min(1, (at + PIECE) / bytes.length))
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function base64(bytes: Uint8Array): string {
  let text = ''
  for (let at = 0; at < bytes.length; at += CHUNK) text += String.fromCharCode(...bytes.subarray(at, at + CHUNK))
  return btoa(text)
}

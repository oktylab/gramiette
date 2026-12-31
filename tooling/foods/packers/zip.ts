import { inflateRawSync } from 'node:zlib'
import { Fault } from '../../system/tools/Fault'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type Entries = Map<string, () => Buffer>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unzip(zip: Buffer): Entries {
  const endOfZip = zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'))
  if (endOfZip < 0) throw new Fault('This is no zip file.', 'Download it again.')
  const count = zip.readUInt16LE(endOfZip + 10)
  const entries: Entries = new Map()
  let at = zip.readUInt32LE(endOfZip + 16)
  for (let i = 0; i < count; i++) {
    const [nameLength, extraLength, commentLength] = [28, 30, 32].map((offset) => zip.readUInt16LE(at + offset))
    const nameEnd = at + 46 + (nameLength ?? 0)
    const entry = {
      isPacked: zip.readUInt16LE(at + 10) !== 0,
      size: zip.readUInt32LE(at + 20),
      start: zip.readUInt32LE(at + 42),
    }
    entries.set(zip.toString('utf8', at + 46, nameEnd), () => contentOf(zip, entry))
    at = nameEnd + (extraLength ?? 0) + (commentLength ?? 0)
  }
  return entries
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function contentOf(zip: Buffer, { isPacked, size, start }: { isPacked: boolean; size: number; start: number }): Buffer {
  const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28)
  const content = zip.subarray(from, from + size)
  return isPacked ? inflateRawSync(content) : content
}

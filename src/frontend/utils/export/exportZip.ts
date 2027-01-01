import { EXPORT_ZIP } from '@/frontend/config/export/exportZip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ZipFile {
  name: string
  text: () => Promise<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function unzip(file: Blob): Promise<ZipFile[] | null> {
  const from = Math.max(0, file.size - EXPORT_ZIP.longestEndBytes)
  const tail = await viewOf(file.slice(from))
  let end = tail.byteLength - 22
  while (end >= 0 && tail.getUint32(end, true) !== EXPORT_ZIP.endMark) end--
  if (end < 0) return null
  const list = await viewOf(file.slice(tail.getUint32(end + 16, true), from + end))
  const files: ZipFile[] = []
  for (let at = 0; at + 46 <= list.byteLength && list.getUint32(at, true) === EXPORT_ZIP.entryMark;) {
    const [name, extra, remark] = [28, 30, 32].map((offset) => list.getUint16(at + offset, true))
    const [isPacked, size, start] = [
      list.getUint16(at + 10, true) !== 0,
      list.getUint32(at + 20, true),
      list.getUint32(at + 42, true),
    ]
    const letters = new Uint8Array(list.buffer, list.byteOffset + at + 46, name)
    files.push({ name: new TextDecoder().decode(letters), text: () => textAt(file, { start, size, isPacked }) })
    at += 46 + (name ?? 0) + (extra ?? 0) + (remark ?? 0)
  }
  return files
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function viewOf(part: Blob): Promise<DataView> {
  return new DataView(await part.arrayBuffer())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Packed {
  start: number
  size: number
  isPacked: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function textAt(file: Blob, { start, size, isPacked }: Packed): Promise<string> {
  const head = await viewOf(file.slice(start, start + 30))
  const from = start + 30 + head.getUint16(26, true) + head.getUint16(28, true)
  const bytes = file.slice(from, from + size)
  if (!isPacked) return bytes.text()
  return new Response(bytes.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ExportZipText {
  name: string
  text: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function zip(files: Iterable<ExportZipText> | AsyncIterable<ExportZipText>): Promise<Blob> {
  const { fileMark, entryMark, endMark, version, utf8Flag, deflate, noDay } = EXPORT_ZIP
  const table = crcTable()
  const parts: BlobPart[] = []
  const list: BlobPart[] = []
  let at = 0
  let count = 0
  for await (const { name, text } of files) {
    const letters = new TextEncoder().encode(name)
    const bytes = new TextEncoder().encode(text)
    const packed = await deflated(bytes)
    const about = [utf8Flag, deflate, 0, noDay]
    const sizes = [crcOf(bytes, table), packed.size, bytes.length]
    const local = [numbers(4, fileMark), numbers(2, version, ...about), numbers(4, ...sizes)]
    parts.push(...local, numbers(2, letters.length, 0), letters, packed)
    list.push(numbers(4, entryMark), numbers(2, version, version, ...about), numbers(4, ...sizes))
    list.push(numbers(2, letters.length, 0, 0, 0, 0), numbers(4, 0, at), letters)
    at += 30 + letters.length + packed.size
    count++
  }
  const { size } = new Blob(list)
  const end = [numbers(4, endMark), numbers(2, 0, 0, count, count), numbers(4, size, at), numbers(2, 0)]
  return new Blob([...parts, ...list, ...end], { type: 'application/zip' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function deflated(bytes: Uint8Array<ArrayBuffer>): Promise<Blob> {
  return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).blob()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function numbers(bytes: 2 | 4, ...values: number[]): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(bytes * values.length))
  for (const [i, value] of values.entries()) {
    if (bytes === 2) view.setUint16(i * 2, value, true)
    else view.setUint32(i * 4, value, true)
  }
  return view.buffer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crcOf(bytes: Uint8Array, table: Uint32Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (table[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crcTable(): Uint32Array {
  return Uint32Array.from({ length: 256 }, (_, byte) => {
    let value = byte
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? EXPORT_ZIP.crcPolynomial ^ (value >>> 1) : value >>> 1
    return value >>> 0
  })
}

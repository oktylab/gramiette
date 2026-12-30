const END = 0x06054b50

const ENTRY = 0x02014b50

const LONGEST_END = 22 + 0xffff

const VERSION = 20

const UTF8 = 0x0800

const DEFLATE = 8

const NO_DAY = 0x0021

interface ZipFile {
  name: string
  text: () => Promise<string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function unzip(file: Blob): Promise<ZipFile[] | null> {
  const from = Math.max(0, file.size - LONGEST_END)
  const tail = await viewOf(file.slice(from))
  let end = tail.byteLength - 22
  while (end >= 0 && tail.getUint32(end, true) !== END) end--
  if (end < 0) return null
  const list = await viewOf(file.slice(tail.getUint32(end + 16, true), from + end))
  const files: ZipFile[] = []
  for (let at = 0; at + 46 <= list.byteLength && list.getUint32(at, true) === ENTRY;) {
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

const viewOf = async (part: Blob): Promise<DataView> => new DataView(await part.arrayBuffer())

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

const TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})

interface TextFile {
  name: string
  text: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function zip(files: TextFile[]): Promise<Blob> {
  const parts: BlobPart[] = []
  const list: BlobPart[] = []
  let at = 0
  for (const { name, text } of files) {
    const letters = new TextEncoder().encode(name)
    const bytes = new TextEncoder().encode(text)
    const packed = await deflated(bytes)
    const about = [UTF8, DEFLATE, 0, NO_DAY]
    const sizes = [crcOf(bytes), packed.size, bytes.length]
    const local = [numbers(4, 0x04034b50), numbers(2, VERSION, ...about), numbers(4, ...sizes)]
    parts.push(...local, numbers(2, letters.length, 0), letters, packed)
    list.push(numbers(4, 0x02014b50), numbers(2, VERSION, VERSION, ...about), numbers(4, ...sizes))
    list.push(numbers(2, letters.length, 0, 0, 0, 0), numbers(4, 0, at), letters)
    at += 30 + letters.length + packed.size
  }
  const { size } = new Blob(list)
  const end = [
    numbers(4, 0x06054b50),
    numbers(2, 0, 0, files.length, files.length),
    numbers(4, size, at),
    numbers(2, 0),
  ]
  return new Blob([...parts, ...list, ...end], { type: 'application/zip' })
}

const deflated = (bytes: Uint8Array<ArrayBuffer>): Promise<Blob> =>
  new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).blob()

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
function crcOf(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

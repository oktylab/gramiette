const TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})
// Version 2 of the format, and names in UTF-8.
const VERSION = 20
const UTF8 = 0x0800
const DEFLATE = 8
// The first of January 1980, where the format begins: the files say themselves when they are from.
const NO_DAY = 0x0021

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
// The lowest byte first, as the format wants them.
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

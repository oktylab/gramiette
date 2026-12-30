export interface ZipFile {
  name: string
  text: () => Promise<string>
}

const END = 0x06054b50
const ENTRY = 0x02014b50
// The end of a zip file, with the longest remark there can be behind it.
const LONGEST_END = 22 + 0xffff

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The files in a zip file, by the list at its end. Null for any other file. Each is unpacked when it is read.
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

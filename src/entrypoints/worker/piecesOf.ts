type Bytes = Uint8Array<ArrayBuffer>

// Small enough that nothing waits long for one of them.
const PIECE = 512 * 1024

// A file as a stream of small pieces, whatever the browser would make of it. Says how much of it was read, 0 to 1.
export function piecesOf(file: Blob, tell: (done: number) => void): ReadableStream<Bytes> {
  let at = 0
  return new ReadableStream({
    async pull(out) {
      if (at >= file.size) return out.close()
      const piece = new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer())
      at += piece.length
      tell(at / file.size)
      out.enqueue(piece)
    },
  })
}

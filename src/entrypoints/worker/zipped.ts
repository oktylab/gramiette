import { piecesOf } from './piecesOf'

// The file made smaller, piece by piece, so that the questions of the screens are answered in between.
export function zipped(file: Blob, tell: (done: number) => void): Promise<Blob> {
  return new Response(piecesOf(file, tell).pipeThrough(new CompressionStream('gzip'))).blob()
}

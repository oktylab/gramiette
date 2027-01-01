import type { Bytes } from './packed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function eachLine(stream: ReadableStream<Bytes>, take: (line: string) => void): Promise<void> {
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader()
  let rest = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    const [end = '', ...lines] = value.split('\n')
    rest += end
    for (const line of lines) {
      take(rest)
      rest = line
    }
  }
  if (rest) take(rest)
}

import { createServer, request } from 'node:http'
import type { AddressInfo } from 'node:net'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Answer = (request: Request) => Promise<Response>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface HttpServer {
  ask: (path: string, headers: Record<string, string>) => Promise<number>
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function httpServer(answer: Answer): Promise<HttpServer> {
  const server = createServer(({ method = 'GET', url = '/', headers }, sent) => {
    const named = Object.entries(headers).map(([name, value]): [string, string] => [name, String(value)])
    void answer(new Request(`http://localhost${url}`, { method, headers: named })).then(async (response) => {
      sent.writeHead(response.status).end(Buffer.from(await response.arrayBuffer()))
    })
  })
  await new Promise<void>((resolve) => void server.listen(0, '127.0.0.1', resolve))
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- a server on a port has such an address
  const { port } = server.address() as AddressInfo
  return {
    ask: (path, headers) =>
      new Promise((resolve, reject) => {
        request({ host: '127.0.0.1', port, path, headers }, (answered) => {
          answered.resume().on('end', () => resolve(answered.statusCode ?? 0))
        })
          .on('error', reject)
          .end()
      }),
    close: () => server.close(),
  }
}

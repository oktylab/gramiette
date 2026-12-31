import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { pageFileOf } from '../serve/steps/pageFiles'
import { PATHS } from '../system/config/paths'
import { Fault } from '../system/tools/Fault'
import { inRoot } from '../system/tools/files'
import { start } from '../system/tools/start'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function serve([port = '3330']: string[]): Promise<void> {
  if (!/^\d+$/.test(port)) throw new Fault(`${port} is no port.`, 'As in: npm run serve 3330')
  if (!existsSync(inRoot(PATHS.app))) throw new Fault('The app is not built.', 'Run npm run build first.')
  const server = createServer(answer).listen(Number(port), '127.0.0.1')
  await once(server, 'listening')
  console.log(`the built app is at http://127.0.0.1:${port}`)
  await once(server, 'close')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function answer({ url = '/' }: IncomingMessage, response: ServerResponse): void {
  try {
    const { status, type, content } = pageFileOf(new URL(url, 'http://127.0.0.1').pathname)
    if (status !== 200) console.log(`${status} ${url}`)
    response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }).end(content)
  } catch (error) {
    console.error(`${url}: ${String(error)}`)
    response.writeHead(400).end()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(serve)

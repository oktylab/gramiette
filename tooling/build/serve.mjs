import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { ROOT } from '../root.mjs'

// another one can be named: an older release
const APP = path.resolve(ROOT, process.argv[3] ?? '.build/app')
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 3330)
const TEXT = {
  html: 'text/html',
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  txt: 'text/plain',
  json: 'application/json',
}
const BINARY = {
  wasm: 'application/wasm',
  png: 'image/png',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where a page can lie, the likeliest first: the web view of the Android app looks in the same order. A page is a file
// with the ending .html, and one page called _ stands for every recipe.
function places(address) {
  const wanted = path.posix.normalize(decodeURIComponent(address))
  if (wanted === '/') return ['/index.html']
  const ofAnyRecipe = wanted.replace(/^\/recipes\/[^/.]+/, '/recipes/_')
  return [wanted, ofAnyRecipe].flatMap((name) => (path.extname(name) ? [name] : [name, `${name}.html`]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function firstOf(names) {
  for (const name of names) {
    const content = await readFile(path.join(APP, name)).catch(() => null)
    if (content) return { name, content }
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function typeOf(name) {
  const ending = path.extname(name).slice(1)
  if (ending in TEXT) return `${TEXT[ending]}; charset=utf-8`
  return BINARY[ending] ?? 'application/octet-stream'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function answer({ url }, response) {
  const { pathname } = new URL(url, 'http://127.0.0.1')
  const page = await firstOf(places(pathname))
  if (!page) console.log(`404 ${url}`)
  const { name, content } = page ?? (await firstOf(['/404.html'])) ?? { name: '404.txt', content: 'not found' }
  response.writeHead(page ? 200 : 404, { 'content-type': typeOf(name), 'cache-control': 'no-store' }).end(content)
}

const server = createServer((request, response) => {
  answer(request, response).catch((error) => {
    console.error(`${request.url}: ${error.message}`)
    response.writeHead(400).end()
  })
})
server.listen(PORT, '127.0.0.1', () => console.log(`the built app is at http://127.0.0.1:${PORT}`))

import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { NextConfig } from 'next'

const { version } = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as { version: string }
const dev = process.env.NODE_ENV === 'development'

const config: NextConfig = {
  env: { NEXT_PUBLIC_APP_VERSION: version },
  // no page changes while the app is installed, so one that was read ahead stays good
  experimental: { staleTimes: { static: 31_536_000 } },
  images: { unoptimized: true },
  // the badge of `next dev` sits on top of the app's own buttons on a phone
  devIndicators: false,
  // The app is a folder of files inside the APK (tooling/build/build.mjs). `next dev` is a server, which
  // needs the rule for recipes the web view and tooling/build/serve.mjs have: one page for every id.
  ...(dev
    ? { rewrites: async () => [{ source: '/recipes/:id((?!new$|_$)[^/]+)', destination: '/recipes/_' }] }
    : { output: 'export' as const }),
}

export default config

import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(fileURLToPath(import.meta.url), '../..')

export const isStarted = (url) => process.argv[1] === fileURLToPath(url)

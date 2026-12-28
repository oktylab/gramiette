import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(fileURLToPath(import.meta.url), '../..')

// Node was started with this file, and did not only import it.
export const isStarted = (url) => process.argv[1] === fileURLToPath(url)

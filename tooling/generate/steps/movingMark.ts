import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { GeneratedFile } from './generated'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function movingMarkFile(root: string): GeneratedFile {
  const drawing = readFileSync(path.join(root, 'data/brand/moving-mark.svg'), 'utf8').trim()
  return {
    file: 'src/frontend/config/mark/movingMark.gen.ts',
    content: `export const MOVING_MARK = ${JSON.stringify(drawing)}\n`,
  }
}

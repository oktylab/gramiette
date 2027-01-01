import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ROOT } from '../../system/config/paths'
import { askIn } from '../../system/tools/programs'
import type { Drawings } from './drawings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function drawLastCommit(read: (folder: string) => Drawings): Promise<Drawings> {
  const folder = mkdtempSync(path.join(tmpdir(), 'gramiette-commit-'))
  try {
    console.log('drawing the last commit, to show what was there')
    execFileSync('bash', ['-c', 'git archive HEAD | tar -x -C "$0"', folder], { cwd: ROOT })
    symlinkSync(path.join(ROOT, 'node_modules'), path.join(folder, 'node_modules'))
    await askIn(folder, 'tsx', 'tooling/commands/draw.ts', 'keep')
    return read(folder)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

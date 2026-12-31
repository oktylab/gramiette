import { readdirSync } from 'node:fs'
import path from 'node:path'
import { PATHS } from '../../system/config/paths'
import { readText } from '../../system/tools/files'
import { type Reference, ReferenceFile } from '../schemas/reference'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface References {
  refs: Record<string, Reference>
  problems: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readReferences(root: string): References {
  const folder = `${PATHS.wikiPages}/refs`
  const refs: Record<string, Reference> = {}
  const problems: string[] = []
  for (const file of readdirSync(path.join(root, folder)).sort()) {
    if (!file.endsWith('.json')) continue
    const part = ReferenceFile.parse(JSON.parse(readText(`${folder}/${file}`, root)))
    for (const [key, reference] of Object.entries(part)) {
      const known = refs[key]
      if (known && known.doi !== reference.doi)
        problems.push(`refs/${file}: ${key} is already another paper (${known.title})`)
      if (!reference.url.startsWith('https://')) problems.push(`refs/${file}: ${key} has no https link`)
      refs[key] ??= reference
    }
  }
  return { refs, problems }
}

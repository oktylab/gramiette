import { renameSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { emojiLibrary, indexText, withTheme } from '../emoji/readers/emojiLibrary'
import { putEmoji } from '../emoji/steps/putEmoji'
import { PATHS } from '../system/config/paths'
import { Fault } from '../system/tools/Fault'
import { inRoot, readText, writeWhole } from '../system/tools/files'
import { start } from '../system/tools/start'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function emoji([name, svg, theme, place]: string[]): Promise<void> {
  if (!name || !svg || !theme || !/^[a-z][a-z\d-]*$/.test(name))
    throw new Fault(
      'An emoji needs its name, its drawing and its theme.',
      'As in: npm run emoji pear ~/Downloads/pear.svg ~/Downloads/theme.css',
    )
  const read = (file: string): string => readFileSync(path.resolve(file), 'utf8')
  const before = emojiLibrary()
  const put = putEmoji({ name, svg: read(svg), theme: read(theme), place }, before)
  if (put.replaced) {
    const kept = inRoot(PATHS.emoji, 'originals', put.replaced)
    mkdirSync(path.dirname(kept), { recursive: true })
    renameSync(inRoot(PATHS.emoji, put.replaced), kept)
  }
  const { emojis, theme: tones } = put.library
  const { file = '' } = emojis.find((one) => one.name === name) ?? {}
  writeWhole(`${PATHS.emoji}/${file}`, put.svg)
  writeWhole(`${PATHS.emoji}/theme.css`, withTheme(readText(`${PATHS.emoji}/theme.css`), before.theme, tones))
  writeWhole(`${PATHS.emoji}/index.json`, indexText(emojis))
  console.log(`${PATHS.emoji}/${file}: put in, with ${tones.size - before.theme.size} new tones`)
  return Promise.resolve()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(emoji)

import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { UI_THINGS, type UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'
import { PATHS } from '../../system/config/paths'
import { filesOfGit, inRoot, readText, writeWhole } from '../../system/tools/files'
import { EMOJI_DRAWINGS } from '../config/emojis'
import { EMOJI_TEXT } from '../config/emojiText'
import { emojiLibrary, emojiNamed, type EmojiLibrary } from '../readers/emojiLibrary'
import type { LibraryEmoji } from '../schemas/libraryEmoji'
import { emojiFilm } from './emojiFilm'
import { emojiStill } from './emojiStill'
import { toneOf } from './tone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShownEmoji {
  file: string
  drawing: LibraryEmoji
  isMoving: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function placeEmojis(): void {
  const library = emojiLibrary()
  const shown = shownEmojis(library)
  const files = new Set(shown.map(({ file }) => file))
  mkdirSync(inRoot(PATHS.emojiShown), { recursive: true })
  const placed = readdirSync(inRoot(PATHS.emojiShown))
  for (const file of placed) if (!files.has(file)) rmSync(inRoot(PATHS.emojiShown, file))
  if (areFresh(shown)) return
  for (const one of shown) writeWhole(path.join(PATHS.emojiShown, one.file), readyEmoji(one, library))
  console.log(`emoji: ${shown.length} files of ${library.emojis.length} emoji`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shownEmojis(library: EmojiLibrary): ShownEmoji[] {
  const names: readonly UiEmoji[] = [...FOOD_ICONS, ...UI_THINGS]
  return names.flatMap((name) => {
    const drawing = emojiNamed(EMOJI_DRAWINGS[name], library)
    const isMoving = drawing.moving && !drawing.jumps
    return [
      { file: `${name}.svg`, drawing, isMoving: false },
      { file: `${name}.film.svg`, drawing, isMoving },
    ]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readyEmoji({ drawing, isMoving }: Omit<ShownEmoji, 'file'>, { theme }: EmojiLibrary): string {
  const { file, seconds = 0, rest = 0 } = drawing
  const svg = readText(`${PATHS.emoji}/${file}`).replace(EMOJI_TEXT.toneUsed, (_, tone: string) => toneOf(tone, theme))
  return isMoving ? emojiFilm(svg, { seconds, rest }) : emojiStill(svg, rest)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function areFresh(shown: ShownEmoji[]): boolean {
  const sources = [
    ...filesOfGit(inRoot(), 'tooling/emoji', 'src/shared/enums/foodIcons.ts', 'src/frontend/config/ui/uiEmojis.ts'),
    ...['index.json', 'theme.css', ...shown.map(({ drawing }) => drawing.file)].map((file) => `${PATHS.emoji}/${file}`),
  ]
  const newest = Math.max(...sources.map(writtenAt))
  return shown.every(({ file }) => writtenAt(path.join(PATHS.emojiShown, file)) >= newest)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const writtenAt = (file: string): number => statSync(inRoot(file), { throwIfNoEntry: false })?.mtimeMs ?? 0

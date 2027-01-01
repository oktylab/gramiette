import path from 'node:path'
import { PATHS } from '../../system/config/paths'
import { Fault } from '../../system/tools/Fault'
import { EMOJI_TEXT } from '../config/emojiText'
import { emojiNamed, tonesIn, type EmojiLibrary } from '../readers/emojiLibrary'
import type { LibraryEmoji } from '../schemas/libraryEmoji'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NewEmoji {
  name: string
  svg: string
  theme: string
  place?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PutEmoji {
  svg: string
  library: EmojiLibrary
  replaced: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function putEmoji({ name, svg, theme, place }: NewEmoji, library: EmojiLibrary): PutEmoji {
  const [, was = ''] = /<svg[^>]* class="emoji ([\w-]+)"/.exec(svg) ?? []
  const [, rest = '0'] = /--rest: ?([\d.]+)/.exec(svg) ?? []
  const [, seconds = ''] = /--loop: ?([\d.]+)s/.exec(svg) ?? []
  if (!was || !seconds)
    throw new Fault(
      `${name} is no finished emoji.`,
      'Its class has to be "emoji <name>" and its film has to say --loop.',
    )
  if (/(fill|stroke|stop-color): ?#(?!0{6}|f{6})/.test(svg))
    throw new Fault(`${name} has colours of its own.`, 'Give it the tones of its theme first.')
  const known = library.emojis.find((emoji) => emoji.name === name)
  const before = known ?? newEntry(name, place, library)
  const { theme: tones, svg: toned } = withTones(svg.replace(/ data-story="[^"]*"/, ''), tonesIn(theme), library.theme)
  const named = toned.replaceAll(new RegExp(`(?<=[\\s".#,])${was}(?=[-\\s"{)])`, 'g'), name)
  const isGoogles = !!known && !known.ours
  const original = isGoogles ? { ours: 'changed' as const, original: `originals/${before.file}` } : {}
  const { off: _off, differs: _differs, rest: _rest, jumps: _jumps, ...kept } = before
  const measured = {
    seconds: Number(seconds),
    bytes: Buffer.byteLength(named),
    ...(Number(rest) && { rest: Number(rest) }),
  }
  const entry: LibraryEmoji = { ...kept, moving: true, ...original, ...measured }
  return {
    svg: named,
    library: { emojis: withEntry(library.emojis, entry), theme: tones },
    replaced: isGoogles ? before.file : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function newEntry(name: string, place: string | undefined, library: EmojiLibrary): LibraryEmoji {
  const folders = new Set(library.emojis.map(({ file }) => path.dirname(file)))
  if (!place)
    throw new Fault(
      `The library has no emoji ${name}.`,
      `Say last from which emoji it is drawn, or its folder: ${[...folders].join(', ')}.`,
    )
  const blank = { name, moving: true, words: [name], bytes: 0 }
  if (folders.has(place)) return { ...blank, file: `${place}/${name}.svg`, ours: 'added' }
  const { file, code } = emojiNamed(place, library)
  return { ...blank, file: `${path.dirname(file)}/${name}.svg`, code, ours: 'changed', from: place }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withEntry(emojis: LibraryEmoji[], entry: LibraryEmoji): LibraryEmoji[] {
  const at = emojis.findIndex(({ name }) => name === entry.name)
  if (at >= 0) return emojis.with(at, entry)
  const folder = `${path.dirname(entry.file)}/`
  return emojis.toSpliced(emojis.findLastIndex(({ file }) => file.startsWith(folder)) + 1, 0, entry)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withTones(
  svg: string,
  its: ReadonlyMap<string, string>,
  ours: ReadonlyMap<string, string>,
): { svg: string; theme: Map<string, string> } {
  const theme = new Map(ours)
  const toned = svg.replace(EMOJI_TEXT.toneUsed, (text, tone: string) => {
    const value = its.get(tone) ?? theme.get(tone)
    if (value === undefined)
      throw new Fault(`No theme has the tone ${tone}.`, `Put it into the theme of the emoji, or into ${PATHS.emoji}/.`)
    if (theme.get(tone) === value) return text
    const same = [...theme].find(([, one]) => one === value)?.[0] ?? freeTone(tone.replace(/-\d+$/, ''), theme)
    theme.set(same, value)
    return `var(${same})`
  })
  return { svg: toned, theme }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function freeTone(family: string, theme: ReadonlyMap<string, string>): string {
  let number = 1
  while (theme.has(`${family}-${number}`)) number += 1
  return `${family}-${number}`
}

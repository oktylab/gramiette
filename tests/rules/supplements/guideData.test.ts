import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { WIKI_SLUGS } from '@/components/wiki/slugs.gen'
import { GUIDE, GuideData } from '@/rules/supplements/guideData'
import file from '../../../data/reference/supplements.json'

const REFS = 'data/wiki/refs'
const References = z.record(z.string(), z.unknown())

describe('the supplement guide', () => {
  it('holds each supplement once, with a page and sources that exist', () => {
    const known = new Set(
      readdirSync(REFS).flatMap((name) =>
        Object.keys(References.parse(JSON.parse(readFileSync(`${REFS}/${name}`, 'utf8')))),
      ),
    )
    expect(new Set(GUIDE.items.map(({ id }) => id)).size).toBe(GUIDE.items.length)
    for (const { id, wiki, refs } of [...GUIDE.items, ...GUIDE.interactions]) {
      expect(WIKI_SLUGS, id).toContain(wiki)
      expect(
        refs.filter((ref) => !known.has(ref)),
        id,
      ).toEqual([])
    }
  })

  it('advises no dose for anything that is not worth taking', () => {
    expect(GUIDE.items.filter(({ grade, dose }) => grade === 'D' && dose)).toEqual([])
  })

  it('refuses a line too long for a phone, a missing language and an unknown grade', () => {
    const first = file.items.at(0)
    const isTaken = (change: object): boolean =>
      GuideData.safeParse({ ...file, items: [{ ...first, ...change }] }).success
    expect(isTaken({})).toBe(true)
    expect(isTaken({ about: { ...first?.about, en: 'x'.repeat(61) } })).toBe(false)
    expect(isTaken({ about: { en: first?.about.en } })).toBe(false)
    expect(isTaken({ grade: 'E' })).toBe(false)
  })
})

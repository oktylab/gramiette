import { bodyOf, type Doc, isDate } from './text'

const NAME = /^docs\/decisions\/(\d{4})-[a-z0-9]+(-[a-z0-9]+)*\.md$/

const HEADINGS = '## Decision, ## Why'

export function decisionProblems({ file, lines }: Doc, numbers: ReadonlySet<string>): string[] {
  const number = NAME.exec(file)?.[1]
  if (!number) return [`${file}: call it NNNN-what-was-decided.md`]
  const body = bodyOf({ file, lines }).map(({ text }) => text)
  const status = body.find((text) => text.startsWith('**Status:** ')) ?? ''
  const next = /^\*\*Status:\*\* Superseded by (\d{4})$/.exec(status)?.[1]
  const isKnown = status === '**Status:** Accepted' || (next !== undefined && numbers.has(next))
  const isDated = body.some((text) => text.startsWith('**Date:** ') && isDate(text))
  const headings = body.filter((text) => text.startsWith('#')).join(', ')
  return [
    ...(lines[0]?.text.startsWith(`# ${number}. `) ? [] : [`${file}:1: title it "# ${number}. What was decided"`]),
    ...(isDated ? [] : [`${file}: needs a **Date:** YYYY-MM-DD line`]),
    ...(isKnown ? [] : [`${file}: needs **Status:** Accepted, or Superseded by the number of one that is there`]),
    ...(headings === HEADINGS ? [] : [`${file}: holds exactly ${HEADINGS}`]),
  ]
}

export const numberOf = (file: string): string => NAME.exec(file)?.[1] ?? ''

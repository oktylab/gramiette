import { bodyOf, type Doc, isDate, type Line } from './text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const DECISION = /^docs\/decisions\/(\d{4})-/

const SECTIONS = ['Goal', 'Sources', 'Requirements', 'Open questions', 'Tasks', 'Done when']

const FIELDS = ['Read', 'Prove', 'Decide', 'Found']

const STAMP = /^> DO NOT FOLLOW: (finished \d{4}-\d{2}-\d{2}\.|dropped \d{4}-\d{2}-\d{2}, because .+\.)$/

const CODE = /`|(?<!\d):\d+\b/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Task {
  head: Line
  number: number
  isDone: boolean
  cites: string[]
  fields: { name: string; text: string }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function decisionProblems({ file, lines }: Doc, files: string[]): string[] {
  const numberOf = (one: string): string => DECISION.exec(one)?.[1] ?? ''
  const body = bodyOf({ file, lines }).map(({ text }) => text)
  const status = body.find((text) => text.startsWith('**Status:** ')) ?? ''
  const next = /^\*\*Status:\*\* Superseded by (\d{4})$/.exec(status)?.[1]
  const isKnown = status === '**Status:** Accepted' || (next && files.some((one) => numberOf(one) === next))
  const isDated = body.some((text) => text.startsWith('**Date:** ') && isDate(text))
  const headings = body.filter((text) => text.startsWith('## ')).join()
  return [
    ...(lines[0]?.text.startsWith(`# ${numberOf(file)}. `)
      ? []
      : [`${file}:1: title it \`# ${numberOf(file)}. <what was decided>\``]),
    ...(isDated ? [] : [`${file}: add a \`**Date:** YYYY-MM-DD\` line`]),
    ...(isKnown
      ? []
      : [`${file}: add a \`**Status:** Accepted\` line, or \`**Status:** Superseded by NNNN\` with one that exists`]),
    ...(headings === '## Decision,## Why'
      ? []
      : [`${file}: hold exactly a \`## Decision\` and a \`## Why\` section, in that order`]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function archiveProblems(doc: Doc): string[] {
  const stamp = bodyOf(doc)[0]?.text ?? ''
  if (STAMP.test(stamp) && isDate(stamp)) return []
  return [
    `${doc.file}: right under the title stands "> DO NOT FOLLOW: finished YYYY-MM-DD." or "… dropped YYYY-MM-DD, because <reason>."`,
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function planProblems(doc: Doc): string[] {
  const { file } = doc
  const [started, ...body] = bodyOf(doc)
  if (!started?.text.startsWith('**Started:** ') || !isDate(started.text)) {
    return [`${file}: right under the title stands **Started:** YYYY-MM-DD`]
  }
  const headings = body.filter(({ text }) => text.startsWith('#')).map(({ text }) => text)
  if (headings.join() !== SECTIONS.map((name) => `## ${name}`).join()) {
    return [`${file}: holds exactly ## ${SECTIONS.join(', ## ')}, in that order`]
  }
  const section = (name: string): Line[] => {
    const from = body.findIndex(({ text }) => text === `## ${name}`) + 1
    const length = body.slice(from).findIndex(({ text }) => text.startsWith('## '))
    return body.slice(from, length < 0 ? undefined : from + length)
  }
  const requirements = section('Requirements')
  const questions = section('Open questions')
  const isAnswered = questions.map(({ text }) => text).join() === 'None.'
  return [
    ...SECTIONS.filter((name) => !section(name).length).map((name) => `${file}: write something under ## ${name}`),
    ...listProblems(section('Sources'), 'a source'),
    ...(isAnswered ? [] : listProblems(questions, 'an open question')),
    ...requirements
      .filter(({ text }, i) => !text.startsWith(`- **R${i + 1}.** `))
      .map(({ at }) => `${at}: a requirement is one line, "- **R1.** …", numbered in order`),
    ...taskProblems(file, section('Tasks'), requirements.length),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const listProblems = (lines: Line[], what: string): string[] =>
  lines.filter(({ text }) => !text.startsWith('- ')).map(({ at }) => `${at}: ${what} is a "- " line`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function taskProblems(file: string, lines: Line[], requirements: number): string[] {
  const { tasks, stray } = tasksOf(lines)
  const cited = new Set(tasks.flatMap(({ cites }) => cites))
  const known = Array.from({ length: requirements }, (_, i) => `R${i + 1}`)
  const isOver = tasks.length > 0 && tasks.every(({ isDone }) => isDone)
  return [
    ...stray.map(({ at }) => `${at}: a task is "- [ ] T1. … (R1)", then its ${FIELDS.join(':, ')}: lines, indented`),
    ...tasks.flatMap((task, i) => oneTask(task, i + 1, known)),
    ...known.filter((one) => !cited.has(one)).map((one) => `${file}: no task delivers ${one}`),
    ...(isOver ? [`${file}: every task is done: move it to docs/archive/ and stamp it as finished`] : []),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tasksOf(lines: Line[]): { tasks: Task[]; stray: Line[] } {
  const tasks: Task[] = []
  const stray: Line[] = []
  for (const line of lines) {
    const head = /^- \[([ x])\] T(\d+)\. \S/.exec(line.text)
    const field = /^ {2}- (Read|Prove|Decide|Found):(.*)$/.exec(line.text)
    const last = tasks.at(-1)
    if (head) {
      const cites = /\((R\d+(?:, R\d+)*)\)\.?$/.exec(line.text)?.[1]?.split(', ') ?? []
      tasks.push({ head: line, number: Number(head[2]), isDone: head[1] === 'x', cites, fields: [] })
    } else if (field && last) last.fields.push({ name: field[1] ?? '', text: (field[2] ?? '').trim() })
    else if (last && ['Found', 'more'].includes(last.fields.at(-1)?.name ?? '') && /^ {4}- \S/.test(line.text)) {
      last.fields.push({ name: 'more', text: line.text.trim() })
    } else stray.push(line)
  }
  return { tasks, stray }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function oneTask({ head, number, isDone, cites, fields }: Task, place: number, known: string[]): string[] {
  const { at, text } = head
  const names = fields.map(({ name }) => name).filter((name) => name !== 'more')
  const toDo = fields.filter(({ name }) => ['Read', 'Prove', 'Decide'].includes(name))
  const found = fields.filter(({ name }) => ['Found', 'more'].includes(name)).some((one) => one.text)
  const isCode = !isDone && [text, ...toDo.map((one) => one.text)].some((one) => CODE.test(one))
  return [
    ...(number === place ? [] : [`${at}: number this task T${place}`]),
    ...(cites.length ? [] : [`${at}: end it with what it delivers, as (R1) or (R1, R3)`]),
    ...cites.filter((one) => !known.includes(one)).map((one) => `${at}: ${one} is no requirement of this plan`),
    ...(names.join() === FIELDS.join() ? [] : [`${at}: needs ${FIELDS.join(':, ')}:, one line each, in that order`]),
    ...toDo.filter((one) => !one.text).map(({ name }) => `${at}: write something behind ${name}:`),
    ...(isDone && !found ? [`${at}: a task that is done says under Found: what was read, proved and decided`] : []),
    ...(!isDone && found ? [`${at}: Found: stays empty until the task is done`] : []),
    ...(isCode ? [`${at}: a task to do names no code and no line: name what to learn`] : []),
  ]
}

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { isStarted, ROOT } from '../root.mjs'
import { exportsOf } from './exportsOf.mjs'

const SRC = path.join(ROOT, 'src/data/wiki')
const LANGS = ['en', 'fr']
const { WIKI_GROUPS: GROUPS } = await exportsOf('src/contracts/wiki.ts')
const cited = (s) =>
  [...s.matchAll(/\[(@[\w-]+(?:\s*[;,]\s*@[\w-]+)*)\]/g)].flatMap((m) =>
    m[1].split(/[;,]/).map((k) => k.trim().slice(1)),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readRefs(problems) {
  const refs = {}
  for (const f of (await readdir(path.join(SRC, 'refs')).catch(() => [])).filter((f) => f.endsWith('.json'))) {
    const part = JSON.parse(await readFile(path.join(SRC, 'refs', f), 'utf8'))
    for (const [k, r] of Object.entries(part)) {
      if (refs[k] && refs[k].doi !== r.doi) problems.push(`refs/${f}: ${k} is already another paper (${refs[k].title})`)
      if (!/^https:\/\//.test(r.url ?? '')) problems.push(`refs/${f}: ${k} has no https link`)
      refs[k] ??= {
        authors: r.authors,
        title: r.title,
        journal: r.journal,
        year: r.year,
        doi: r.doi ?? null,
        pmid: r.pmid ?? null,
        url: r.url,
        pdf: r.pdf || null,
        type: r.type,
        read: r.read === 'full' ? 'full' : 'abstract',
        finding: r.finding,
      }
    }
  }
  return refs
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function readMeta(text) {
  const lines = text.split('\n').filter((l) => l.includes(':'))
  return Object.fromEntries(
    lines.map((l) => {
      const at = l.indexOf(':')
      const value = l.slice(at + 1).trim()
      return [l.slice(0, at).trim(), value.replace(/^(['"])(.*)\1$/, '$2')]
    }),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// the app says "tu"
function formalWords(text) {
  const words =
    text
      .replace(/\]\([^)]*\)|\[@[^\]]*\]/g, ']')
      .match(/(?<!\p{L})(vous|votre|vos|vôtres?|êtes|\p{L}+ez)(?!\p{L})/giu) ?? []
  return [...new Set(words)].filter((w) => !/^(chez|assez|nez|rez)$/i.test(w))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function faults({ meta, body, lang }, refs, slugs) {
  const text = `${meta.title} ${meta.summary} ${body}`
  const missing = ['title', 'summary', 'group', 'icon', 'order'].filter((k) => !meta[k])
  const links = [...body.matchAll(/\]\(wiki:([\w-]+)\)/g)].map(([, s]) => s)
  return [
    ...missing.map((k) => `${k} is missing`),
    ...(GROUPS.includes(meta.group) ? [] : [`unknown group ${meta.group}`]),
    ...(/[—–]/.test(text) ? ['a long dash'] : []),
    ...(/<\/?[a-z][^>]*>/i.test(body) ? ['HTML'] : []),
    ...(lang === 'fr' ? formalWords(text) : []).map((w) => `"${w}", but the app says "tu"`),
    ...cited(body)
      .filter((k) => !refs[k])
      .map((k) => `unknown source @${k}`),
    ...links.filter((s) => !slugs.has(s)).map((s) => `link to a page that does not exist: ${s}`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function readWiki() {
  const problems = []
  const refs = await readRefs(problems)
  const files = (await readdir(SRC)).filter((f) => /\.(en|fr)\.md$/.test(f)).sort()
  const slugs = new Set(files.map((f) => f.replace(/\.(en|fr)\.md$/, '')))
  const pages = { en: [], fr: [] }
  const used = new Set()
  for (const f of files) {
    const [, slug, lang] = f.match(/^(.+)\.(en|fr)\.md$/)
    const m = (await readFile(path.join(SRC, f), 'utf8')).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
    if (!m) {
      problems.push(`${f}: no front matter`)
      continue
    }
    const meta = readMeta(m[1])
    const body = m[2].trim()
    problems.push(...faults({ meta, body, lang }, refs, slugs).map((p) => `${f}: ${p}`))
    cited(body).forEach((k) => used.add(k))
    pages[lang].push({
      slug,
      title: meta.title,
      summary: meta.summary,
      group: meta.group,
      icon: meta.icon,
      order: Number(meta.order),
      updated: meta.updated ?? '',
      minutes: Math.max(1, Math.round(body.split(/\s+/).length / 220)),
      body,
    })
  }
  for (const s of slugs)
    for (const l of LANGS) if (!pages[l].some((p) => p.slug === s)) problems.push(`${s}: not in ${l}`)
  for (const l of LANGS)
    pages[l].sort(
      (a, b) =>
        GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.order - b.order || a.title.localeCompare(b.title),
    )
  const unused = Object.keys(refs).filter((k) => !used.has(k))
  return { pages, refs, problems, unused, slugs: [...slugs].sort() }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function buildWiki() {
  const w = await readWiki()
  await mkdir(path.join(ROOT, 'public/wiki'), { recursive: true })
  for (const l of LANGS)
    await writeFile(path.join(ROOT, `public/wiki/${l}.json`), JSON.stringify({ pages: w.pages[l], refs: w.refs }))
  await writeFile(
    path.join(ROOT, 'src/components/wiki/slugs.gen.ts'),
    `// Generated by tooling/build/wiki.mjs. Do not edit.\nexport const WIKI_SLUGS = ${JSON.stringify(w.slugs)} as const\nexport type WikiSlug = (typeof WIKI_SLUGS)[number]\n`,
  )
  return w
}

if (isStarted(import.meta.url)) {
  const check = process.argv.includes('--check')
  const w = check ? await readWiki() : await buildWiki()
  console.log(
    `wiki: ${w.pages.en.length} pages, ${Object.keys(w.refs).length} sources${w.unused.length ? `, ${w.unused.length} not cited: ${w.unused.join(' ')}` : ''}`,
  )
  w.problems.forEach((p) => console.log('  problem: ' + p))
  if (check && w.problems.length) process.exit(1)
}

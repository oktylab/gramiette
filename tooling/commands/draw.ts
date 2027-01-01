import { accessFindings } from '../access/steps/accessFindings'
import { accessReport } from '../access/steps/accessReport'
import { REPORT } from '../draw/config/report'
import { changesReport, some } from '../draw/steps/changesReport'
import { type Drawings, drawingsOf } from '../draw/steps/drawings'
import { drawPages } from '../draw/steps/drawPages'
import { compareWithKept, keepDrawings, writeDrawings } from '../draw/steps/keptPages'
import { PATHS } from '../system/config/paths'
import { chosen } from '../system/tools/chosen'
import { Fault } from '../system/tools/Fault'
import { writeWhole } from '../system/tools/files'
import { start } from '../system/tools/start'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Complaint {
  what: string
  wayOut: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function draw(asked: string[]): Promise<void> {
  if (asked.length) chosen(asked, { keep: true })
  const { pages } = await drawPages()
  const errors = pages.flatMap(({ path, locale, errors: found }) => found.map((error) => `${locale} ${path}: ${error}`))
  if (errors.length)
    throw new Fault(
      `Not every page could be drawn:\n  ${errors.join('\n  ')}`,
      'npx vitest run --config tooling/settings/vitest.config.ts tests/tooling/draw says it in full.',
    )
  const now = drawingsOf(pages)
  if (asked.length) accept(now)
  else tell([await compare(now), await listen(now)])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function accept(now: Drawings): void {
  const changed = keepDrawings(now)
  console.log(`${now.size} drawings accepted in ${PATHS.pagesRecord}, ${changed.length} of them changed`)
  if (changed.length) console.log(some(changed))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function compare(now: Drawings): Promise<Complaint | null> {
  const found = await compareWithKept(now)
  const count = found.changed.length + found.added.length + found.gone.length
  if (!count) return null
  writeDrawings('now', now)
  writeWhole(PATHS.pageChanges, changesReport(found, Infinity))
  return {
    what: `${count} of ${now.size} drawings are not as they were accepted.\n\n${changesReport(found, REPORT.changes)}\n`,
    wayOut: `If all of it is wanted: npm run draw keep. All changes: ${PATHS.pageChanges}, the pages: ${PATHS.drawings}/kept and now.`,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function listen(now: Drawings): Promise<Complaint | null> {
  const findings = await accessFindings(now)
  if (!findings.length) return null
  return {
    what: `${findings.length} things on the pages shut out somebody who hears the screen or has only a keyboard.\n\n${accessReport(findings)}\n`,
    wayOut: 'Put them right in the component; docs/guides/design.md, "Nothing is told by colour alone", says why.',
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tell(complaints: (Complaint | null)[]): void {
  const [first, second] = complaints.filter((one) => one !== null)
  if (!first) return console.log('all drawings are as they were accepted, and everybody can use them')
  if (!second) throw new Fault(first.what, first.wayOut)
  throw new Fault(`${first.what}\n${first.wayOut}\n\n${second.what}`, second.wayOut)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(draw)

import { cellsOf, isDivider, isRow, ticked } from './docs/text'
import { exists, list, read } from './tree'

export const guide = 'docs/guides/data.md'

export const rules = [
  'Named: NOTICE.md names a licence, a source and files that are there for all that comes from others',
]

const PLACE = '## Third-party software'

const HEAD = '| Project | Licence | What stands here | Files |'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const notice = read(root, 'NOTICE.md')
  const rows = notice.slice(notice.indexOf(PLACE)).split('\n').filter(isRow)
  const [head = '', , ...projects] = rows
  if (!notice.includes(PLACE) || head !== HEAD) return [`NOTICE.md: "${PLACE}" has a table that starts with ${HEAD}`]
  return projects.filter((row) => !isDivider(row)).flatMap((row) => problemsOf(root, row))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function problemsOf(root: string, row: string): string[] {
  const [project = '', licence = '', what = '', files = ''] = cellsOf(row)
  const named = ticked(files)
  const gone = named.filter((file) => !(file.includes('*') ? list(root, file).length : exists(root, file)))
  return [
    ...(licence && what ? [] : [`NOTICE.md: ${project} needs its licence and what of it stands here`]),
    ...(named.length ? [] : [`NOTICE.md: ${project} names no file: say where it stands, or remove the row`]),
    ...gone.map((file) => `NOTICE.md: ${project} names \`${file}\`, which is gone: name where it stands now`),
  ]
}

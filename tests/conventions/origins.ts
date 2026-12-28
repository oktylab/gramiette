import { list, read } from './tree'

const HOLDERS = ['src/**/*.{ts,tsx}', 'tooling/**/*.{ts,mjs}', 'mobile/android/app/src/main/res/**/*.xml']
const NOTE = /(?:\/\/|\*|<!--) ?Origin: ([^,\n]+), ([^\n]+)/g
const ROW = /^\| (?:\[([^\]]+)\]\([^)]+\)|([^|[]+?)) \| ([\w.-]+) \|/gm

interface Note {
  file: string
  project: string
  rest: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A note in the code and a row under "Third-party software" in the notice belong together.
export function problems(root: string): string[] {
  const licences = licencesIn(read(root, 'NOTICE.md'))
  const notes = list(root, ...HOLDERS).flatMap((file) => notesIn(file, read(root, file)))
  const noted = new Set(notes.map(({ project }) => project))
  const missing = [...licences.keys()].filter((project) => !noted.has(project))
  return [
    ...notes.flatMap(({ file, project, rest }) => {
      const licence = licences.get(project)
      if (!licence) return [`${file}: NOTICE.md does not name ${project}: add it under "Third-party software"`]
      if (rest.startsWith(licence)) return []
      return [`${file}: NOTICE.md says ${project} is under ${licence}, this note not`]
    }),
    ...missing.map((project) => `NOTICE.md: no file has a note "Origin: ${project}, ...": bring it back`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function licencesIn(notice: string): Map<string, string> {
  const rows = notice.slice(notice.indexOf('## Third-party software')).matchAll(ROW)
  const licences = new Map([...rows].map((row) => [row.at(1) ?? row.at(2) ?? '', row.at(3) ?? '']))
  // the head of the table
  licences.delete('Project')
  return licences
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function notesIn(file: string, text: string): Note[] {
  return [...text.matchAll(NOTE)].map(([, project = '', rest = '']) => ({ file, project, rest }))
}

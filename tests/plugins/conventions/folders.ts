import path from 'node:path'
import { exists, importedNames, list, parse } from './tree'

const SCREENS = 'src/{app,components,features,page}'
const MOST = 15
// What stands beside the parts of a folder and is none of them.
const NO_PART = /(\/(index|messages)|\.const|\.gen|\.d)\.tsx?$/
// Building blocks and the frame of the app are shared, also while only one screen uses them.
const ALWAYS_SHARED = /^src\/components\/(ui|charts|shell)\//
// Named after the kind of file and not after a topic, so that everything ends up in them.
const NO_TOPIC = /\/(hooks|utils|helpers|constants|types|common|misc)\//
// Being rebuilt; the line goes once they are done.
const LATER = /^src\/features\/(activity|today)(\/|$)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A folder is one topic that can be read at a glance, and a part stands where it is used.
export function problems(root: string): string[] {
  const files = list(root, `${SCREENS}/**/*.{ts,tsx}`)
  return [...tooFull(files), ...withoutTopic(files), ...ownerless(root, files), ...ofOneFeature(root, files)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tooFull(files: string[]): string[] {
  const folders = Map.groupBy(
    files.filter((file) => !NO_PART.test(file)),
    (file) => path.posix.dirname(file),
  )
  return [...folders]
    .filter(([folder, parts]) => parts.length > MOST && !LATER.test(folder))
    .map(
      ([folder, parts]) => `${folder}: ${parts.length} files, ${MOST} are the most: give a topic of it its own folder`,
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withoutTopic(files: string[]): string[] {
  return files.filter((file) => NO_TOPIC.test(file)).map((file) => `${file}: name its folder after what it is about`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ownerless(root: string, files: string[]): string[] {
  return files
    .filter((file) => file.includes('.const.'))
    .filter((file) => !['.ts', '.tsx'].some((end) => exists(root, file.replace(/\.const\.tsx?$/, end))))
    .map((file) => `${file}: stands beside no file of that name: name it after the one that uses it`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A component that only one feature shows, and nothing shared does.
function ofOneFeature(root: string, files: string[]): string[] {
  const users = new Map<string, Set<string>>()
  for (const file of files.filter((one) => !one.endsWith('/index.ts'))) {
    const place = /^src\/features\/\w+/.exec(file)?.[0] ?? 'shared'
    for (const name of importedNames(parse(root, file), /^(@\/components\/|\.\/)/)) {
      users.set(name, (users.get(name) ?? new Set()).add(place))
    }
  }
  return files
    .filter((file) => file.startsWith('src/components/') && file.endsWith('.tsx') && !ALWAYS_SHARED.test(file))
    .flatMap((file) => {
      const [only, ...others] = users.get(path.posix.basename(file, '.tsx')) ?? []
      if (!only || others.length || only === 'shared') return []
      return [`${file}: only ${only} uses it: move it there, until another feature needs it too`]
    })
}

import type { Fixed } from '@/shared/core/fixed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type UnitKind =
  'component' | 'hook' | 'context' | 'constant' | 'table' | 'function' | 'class' | 'instance' | 'type' | 'effect'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type FileKind = 'part' | 'hook' | 'class' | 'subject' | 'values' | 'index' | 'command' | 'rule'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FileKindOptions {
  files?: readonly string[]
  suffixes?: readonly string[]
  only?: FileKind
  kind?: FileKind
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FILE_KINDS: Fixed<Record<FileKind, { holds: UnitKind[]; says: string }>> = {
  part: { holds: ['component', 'type'], says: 'its props, one component, and nothing else' },
  hook: { holds: ['hook', 'context', 'type'], says: 'types, one hook, and nothing else' },
  class: {
    holds: ['class', 'instance', 'type'],
    says: 'types, one class, the one object of it the app shares, and nothing else',
  },
  subject: { holds: ['function', 'type'], says: 'the functions of its subject and their types' },
  values: { holds: ['constant', 'table', 'instance', 'type'], says: 'values and their types' },
  index: { holds: [], says: 'named re-exports' },
  command: { holds: ['function', 'type', 'effect'], says: 'functions, and await start(…) as its last line' },
  rule: { holds: ['table', 'function', 'type'], says: 'one rule, its functions and their types' },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const VALUE_GOES =
  'write it where it is used when the place names it, else into the config of its owner, or into enums when it is a closed list'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const WAY_OUT: Fixed<Record<UnitKind, string>> = {
  component: 'give it a .tsx file of its name',
  hook: 'give it a use….ts file of its name',
  context: 'move it into the file of the hook that reads it',
  constant: VALUE_GOES,
  table: VALUE_GOES,
  function: 'move it into the utils of its owner, or make it a private method when it needs the object',
  class: 'give it a .ts file of its name',
  instance: 'keep it beside its class, in the file of that name',
  type: 'move it beside the hook, the function or the schema that makes it',
  effect:
    "a file only declares: do this in a function, or in if (typeof window !== 'undefined') when it cannot wait for one",
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FILE_LIMITS = { hooks: 7, exports: 10 } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const EMPTY_NAME =
  /^(logic|hooks|constants|types|utils?|helpers?|common|shared|misc|data|stuff|things|info|manager|handler)$/i

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FILE_KIND_MESSAGES = {
  place: '{{file}} holds {{says}}. {{name}} is a {{kind}}: {{wayOut}}.',
  only: 'This folder holds only a {{only}} per file, not {{file}}.',
  second: 'One {{kind}} per file: give {{name}} a file of its own.',
  file: 'This file holds {{name}}: call both the same.',
  arrow: 'Write {{name}} as a function declaration.',
  object: 'The one object of {{base}} is called {{name}}, and there is one.',
  subjects: '{{file}} exports {{count}} functions, {{most}} are the most: it has more than one subject.',
  suffix: 'A class of this folder ends in {{suffixes}}, not {{name}}.',
  start: 'A command does one thing at its top: await start(…), as its last line.',
  hidden: `{{name}} is a fixed value under a name of its own: ${VALUE_GOES}.`,
  props:
    '{{file}} holds {{base}}Props and {{base}} and nothing else. {{name}} is a type: move it beside the hook, the function or the schema that makes it.',
  first: 'The props stand above the component: move {{name}} up.',
  answer: 'A component answers ReactElement, or ReactElement | null.',
  piece: '{{name}} draws a piece of the screen: make it a component in a file of its own.',
  drawer: 'Call {{file}} after its subject: a name every folder could have says nothing about what belongs in it.',
  shown: 'Nobody else needs {{name}}: take the export off it.',
  hooks: '{{name}} calls {{count}} hooks, {{most}} are the most: give what belongs together a hook of its own.',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type FileKindMessage = keyof typeof FILE_KIND_MESSAGES

import path from 'node:path'

const HOOK = /^use[A-Z]/
const COMPONENT = /^[A-Z]/
const VALUE = /^[A-Z][A-Z0-9_]*$/
const PIECE = /^React(Element|Node)\b/
const TYPES = /^TS(Interface|TypeAlias)Declaration$/
const MAKES_COMPONENT = /^(dynamic|memo|forwardRef|lazy)$/
const DRAWER = /^(logic|hooks|constants|types|utils?|helpers?|common|shared|misc|data|stuff)$/
const MOST_HOOKS = 7

const PRIVATE = ['function', 'table', 'context', 'type', 'constant']

const KINDS = {
  part: {
    holds: ['component', 'hook', ...PRIVATE],
    says: 'one component, and the hooks, functions, types and numbers only it uses',
  },
  hook: { holds: ['hook', ...PRIVATE], says: 'one hook, and what only it uses' },
  class: {
    holds: ['class', 'instance', ...PRIVATE],
    says: 'one class, the one object of it the app shares, and what only it uses',
  },
  subject: {
    holds: ['function', 'table', 'class', 'instance', 'type', 'constant'],
    says: 'the functions, types and numbers of its subject, and the class behind them',
  },
  pages: { holds: ['table', 'instance', 'constant', 'type'], says: 'one table from an address to its screen' },
  messages: { holds: ['constant'], says: 'one table of texts' },
  index: { holds: [], says: 'named re-exports' },
}

const SHOWS = { part: /^type$/, hook: /^(type|context)$/, class: /^(type|instance)$/, subject: /^(?!class$)/ }

const WAY_OUT = {
  component: 'give it a .tsx file of its name',
  hook: 'give it a use….ts file of its name',
  context: 'move it into the file of the hook that reads it',
  constant: 'move it into the file that reads it, or of its subject',
  function: 'move it into the .ts file of its subject',
  table: 'move it into the .ts file of its subject',
  class: 'give it a .ts file of its name',
  instance: 'keep it beside its class, in the file of that name',
  type: 'move it beside what takes it',
  effect:
    "a file only declares: do this in a function, or in if (typeof window !== 'undefined') when it cannot wait for one",
}

const ERRORS = /^(App)?Error$/

const inner = (node) => (node.type.startsWith('Export') && node.declaration ? node.declaration : node)
const leftOf = (node) => (node.left ? leftOf(node.left) : node)
const isStart = (node) => node.type === 'IfStatement' && leftOf(node.test).operator === 'typeof'
const isFunction = (node) => /^(Arrow)?Function/.test(node?.type ?? '')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function plain(node) {
  while (/^TS(As|Satisfies)Expression$/.test(node?.type ?? '')) node = node.expression
  return node
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOfFile(filename, allowed) {
  const base = path.basename(filename).replace(/\.tsx?$/, '')
  if (allowed.includes(base) && KINDS[base]) return base
  if (filename.endsWith('.tsx')) return 'part'
  if (HOOK.test(base)) return 'hook'
  return COMPONENT.test(base) ? 'class' : 'subject'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function units(statement) {
  const node = inner(statement)
  if (TYPES.test(node.type)) return [{ node, name: node.id.name, kind: 'type' }]
  if (node.type === 'ClassDeclaration')
    return [{ node, name: node.id?.name ?? '', kind: 'class', parent: node.superClass?.name }]
  if (node.type === 'FunctionDeclaration') return [{ node, name: node.id?.name ?? '', value: node }]
  if (node.type === 'VariableDeclaration') {
    return node.declarations.map(({ id, init }) => ({ node, name: id.name ?? '', value: plain(init) }))
  }
  if (statement.type === 'ExportDefaultDeclaration') return [{ node, name: 'default', kind: 'table' }]
  return /^(Import|Export|TS)/.test(node.type) || node.directive || isStart(node)
    ? []
    : [{ node, name: 'this', kind: 'effect' }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nodesIn(node, found = []) {
  if (!node || typeof node !== 'object' || /^TS/.test(node.type ?? '')) return found
  if (Array.isArray(node)) return node.reduce((all, one) => nodesIn(one, all), found)
  if (!node.type) return found
  found.push(node)
  for (const [key, value] of Object.entries(node)) if (key !== 'parent') nodesIn(value, found)
  return found
}

const isMadeOfCode = (value, known) =>
  nodesIn(value).some((node) => {
    if (isFunction(node) || node.type === 'JSXElement') return true
    if (node.type !== 'Identifier' || VALUE.test(node.name)) return false
    const { parent } = node
    if (parent.type === 'Property' && parent.key === node && parent.value !== node) return false
    if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return false
    return known.has(node.name)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOf({ name, value }, known, text, file) {
  const isMade = value?.type === 'CallExpression' && MAKES_COMPONENT.test(value.callee.name ?? '')
  const draws = file.endsWith('.tsx') && COMPONENT.test(name) && !VALUE.test(name)
  if (isMade || (draws && isFunction(value))) return 'component'
  if (isFunction(value)) return HOOK.test(name) ? 'hook' : 'function'
  if (/^createContext\b/.test(value ? text(value) : '')) return 'context'
  const news = nodesIn(value).filter(({ type }) => type === 'NewExpression')
  if (news.some(({ callee }) => !(callee.name in globalThis) && callee.type === 'Identifier')) return 'instance'
  return isMadeOfCode(value, known) ? 'table' : 'constant'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unitsIn(program, text, file) {
  const raw = program.body.flatMap(units)
  const imported = program.body
    .filter(({ type, importKind }) => type === 'ImportDeclaration' && importKind !== 'type')
    .filter(({ source }) => !/^(@\/)?(config|domain)\/|^zod$/.test(source.value.replace(/^@\//, '')))
    .flatMap(({ specifiers }) => specifiers.map(({ local }) => local.name))
  const own = raw.filter(({ value, kind }) => kind === 'class' || isFunction(value)).map(({ name }) => name)
  const known = new Set([...imported, ...own])
  return raw.map((unit) => {
    if (unit.parent === 'Component') return { ...unit, kind: 'component' }
    if (ERRORS.test(unit.parent) && !file.startsWith(`${unit.name}.`)) return { ...unit, kind: 'function' }
    return { ...unit, kind: unit.kind ?? kindOf(unit, known, text, file) }
  })
}

const isShown = ({ node }) => node.parent.type.startsWith('Export')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misplaced(context, { file, kind }, { node, name, kind: one }) {
  const { holds, says } = KINDS[kind]
  if (!holds.includes(one)) {
    context.report({ node, messageId: 'place', data: { file, says, name, kind: one, wayOut: WAY_OUT[one] } })
    return
  }
  const isMain = one === kind || (kind === 'part' && one === 'component')
  if (!SHOWS[kind] || isMain || !isShown({ node }) || SHOWS[kind].test(one)) return
  context.report({ node, messageId: 'shown', data: { file, kind, name } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function main(context, { base, file, suffixes }, found, wanted) {
  const all = found.filter((unit) => unit.kind === wanted)
  const first = all.find(({ name }) => name === base) ?? all.find(isShown) ?? all[0]
  for (const { node, name } of all.filter((unit) => unit !== first && (wanted !== 'hook' || isShown(unit)))) {
    context.report({ node, messageId: 'second', data: { file, kind: wanted, name } })
  }
  if (!first) {
    if (found.every((unit) => unit.kind === 'type')) return
    return context.report({ node: context.sourceCode.ast, messageId: 'file', data: { name: 'something else' } })
  }
  const { node, name } = first
  if (suffixes && !suffixes.some((suffix) => name.endsWith(suffix))) {
    context.report({ node, messageId: 'suffix', data: { name, suffixes: suffixes.join(' or ') } })
  } else if (name !== base) context.report({ node, messageId: 'file', data: { name } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function component(context, { node, name, value }) {
  const text = (one) => context.sourceCode.getText(one)
  const answer = value.returnType?.typeAnnotation
  if (answer && text(answer) === 'ReactNode') context.report({ node: answer, messageId: 'answer' })
  const calls = text(value).match(/\buse[A-Z]\w*(<[^()]*>)?\(/g) ?? []
  if (calls.length <= MOST_HOOKS) return
  context.report({ node, messageId: 'hooks', data: { name, count: calls.length, most: MOST_HOOKS } })
}

export default {
  meta: {
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          files: { type: 'array', items: { type: 'string' } },
          suffixes: { type: 'array', items: { type: 'string' } },
          only: { type: 'string' },
        },
      },
    ],
    messages: {
      place: '{{file}} holds {{says}}. {{name}} is a {{kind}}: {{wayOut}}.',
      only: 'This folder holds only a {{only}} per file, not {{file}}.',
      second: 'One {{kind}} per file: give {{name}} a file of its own.',
      file: 'This file holds {{name}}: call both the same.',
      suffix: 'A class of this folder ends in {{suffixes}}, not {{name}}.',
      props: 'Call these {{name}}Props, after the component they are for.',
      answer: 'A component answers ReactElement, or ReactElement | null.',
      piece: '{{name}} draws a piece of the screen: make it a component in a file of its own.',
      drawer: 'Call {{file}} after its subject: a name every folder could have says nothing about what belongs in it.',
      shown:
        '{{file}} is read for its {{kind}}: take the export off {{name}}, or move it to the .ts file of its subject.',
      hooks: '{{name}} calls {{count}} hooks, {{most}} are the most: give what belongs together a hook of its own.',
    },
  },
  create(context) {
    const { files = [], suffixes, only } = context.options[0] ?? {}
    const file = path.basename(context.filename)
    const base = file.replace(/\.tsx?$/, '')
    const kind = kindOfFile(context.filename, files)
    const text = (node) => context.sourceCode.getText(node)
    const about = { base, file, kind, suffixes }

    return {
      Program(program) {
        if (only && kind !== only) return context.report({ node: program, messageId: 'only', data: { only, file } })
        if (DRAWER.test(base)) context.report({ node: program, messageId: 'drawer', data: { file } })
        const found = unitsIn(program, text, file)
        for (const unit of found) misplaced(context, about, unit)
        if (kind === 'class' || kind === 'hook') main(context, about, found, kind)
        if (kind !== 'part') return
        main(context, about, found, 'component')
        for (const unit of found) if (unit.kind === 'component' && isFunction(unit.value)) component(context, unit)
      },
      ':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)[id.name="Props"]': (node) =>
        context.report({ node: node.id, messageId: 'props', data: { name: base } }),
      'BlockStatement > :matches(FunctionDeclaration, VariableDeclaration)'(node) {
        if (kind !== 'part') return
        for (const { name, value } of units(node)) {
          const answer = isFunction(value) && value.returnType?.typeAnnotation
          if (answer && PIECE.test(text(answer))) context.report({ node, messageId: 'piece', data: { name } })
        }
      },
    }
  },
}

import type { TSESLint, TSESTree } from '@typescript-eslint/utils'
import path from 'node:path'
import {
  EMPTY_NAME,
  FILE_KIND_MESSAGES,
  FILE_KINDS,
  FILE_LIMITS,
  type FileKind,
  type FileKindMessage,
  type FileKindOptions,
  WAY_OUT,
} from '../config/fileKinds'
import { inner, isFunction, isShown } from '../readers/nodes'
import { foundIn, type Unit, unitsIn } from '../readers/units'
import { ownerOf } from '../scopes/owners'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Context = Readonly<TSESLint.RuleContext<FileKindMessage, [FileKindOptions?]>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface File {
  base: string
  file: string
  kind: FileKind
  suffixes: readonly string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const fileKind: TSESLint.RuleModule<FileKindMessage, [FileKindOptions?]> = {
  meta: {
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          files: { type: 'array', items: { type: 'string' } },
          suffixes: { type: 'array', items: { type: 'string' } },
          only: { type: 'string' },
          kind: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
    messages: FILE_KIND_MESSAGES,
  },
  defaultOptions: [],
  create(context) {
    const about = fileOf(context)
    const text = (node: TSESTree.Node): string => context.sourceCode.getText(node)
    return {
      Program: (program) => checkFile(context, about, program),
      'PropertyDefinition[readonly=true] > Literal.value': ({ parent }: TSESTree.Literal) => {
        const name = parent.type === 'PropertyDefinition' ? text(parent.key) : ''
        context.report({ node: parent, messageId: 'hidden', data: { name } })
      },
      ':function VariableDeclaration[kind="const"] > VariableDeclarator[id.type="Identifier"] > Literal.init': ({
        parent,
      }: TSESTree.Literal) => {
        const name = parent.type === 'VariableDeclarator' ? text(parent.id) : ''
        context.report({ node: parent, messageId: 'hidden', data: { name } })
      },
      'BlockStatement > :matches(FunctionDeclaration, VariableDeclaration)': (node: TSESTree.Node) => {
        if (about.kind !== 'part') return
        for (const { name, value } of foundIn(node)) {
          const answer = isFunction(value) && value.returnType?.typeAnnotation
          const isPiece = answer && /^React(Element|Node)\b/.test(text(answer))
          if (isPiece) context.report({ node, messageId: 'piece', data: { name } })
        }
      },
    }
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fileOf({ filename, options, sourceCode }: Context): File {
  const { files = [], suffixes = [], kind } = options[0] ?? {}
  const file = path.basename(filename)
  const base = file.replace(/\.tsx?$/, '')
  const about = { base, file, suffixes }
  if (files.includes('index') && base === 'index') return { ...about, kind: 'index' }
  if (kind) return { ...about, kind }
  if (file.endsWith('.tsx')) return { ...about, kind: 'part' }
  if (/^use[A-Z]/.test(base)) return { ...about, kind: 'hook' }
  const hasClass = sourceCode.ast.body.some((statement) => {
    const node = inner(statement)
    if (node.type !== 'ClassDeclaration') return false
    const parent = node.superClass?.type === 'Identifier' ? node.superClass.name : ''
    return !/^(App)?Error$|^Component$/.test(parent)
  })
  return { ...about, kind: hasClass || /^[A-Z]/.test(base) ? 'class' : 'subject' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkFile(context: Context, about: File, program: TSESTree.Program): void {
  const { file, kind } = about
  const { only } = context.options[0] ?? {}
  if (only && kind !== only) return context.report({ node: program, messageId: 'only', data: { only, file } })
  if (isDrawer(context.filename, about.base)) context.report({ node: program, messageId: 'drawer', data: { file } })
  const found = unitsIn(program, file)
  found.forEach((unit, i) => checkPlace(context, about, unit, found.slice(0, i)))
  if (kind === 'class' || kind === 'hook') checkMain(context, about, found, kind)
  if (kind === 'class') checkShared(context, about, found)
  if (kind === 'subject') checkExports(context, about, found)
  if (kind === 'command') checkStart(context, found)
  if (kind !== 'part') return
  checkMain(context, about, found, 'component')
  for (const unit of found) if (unit.kind === 'component') checkComponent(context, unit)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isDrawer(filename: string, base: string): boolean {
  if (filename.endsWith('src/shared/i18n/messages/app/common.ts')) return false
  if (base.startsWith('use')) return false
  const rest = base.replace(new RegExp(`^${ownerOf(filename)}`, 'i'), '')
  return EMPTY_NAME.test(base) || EMPTY_NAME.test(rest)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkPlace(context: Context, { base, file, kind }: File, unit: Unit, before: Unit[]): void {
  const { node, name, kind: one } = unit
  const { holds, says } = FILE_KINDS[kind]
  const data = { file, says, name, base, kind: one, wayOut: WAY_OUT[one] }
  if (!holds.includes(one)) return context.report({ node, messageId: 'place', data })
  if (kind !== 'part' || one !== 'type') return
  if (name !== `${base}Props`) context.report({ node, messageId: 'props', data })
  else if (isShown(node)) context.report({ node, messageId: 'shown', data })
  else if (before.some(({ kind: earlier }) => earlier === 'component'))
    context.report({ node, messageId: 'first', data })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkMain(context: Context, { base, file, suffixes }: File, found: Unit[], kind: Unit['kind']): void {
  const all = found.filter((unit) => unit.kind === kind)
  const first = all.find(({ name }) => name === base) ?? all.find(({ node }) => isShown(node)) ?? all[0]
  for (const { node, name } of all.filter((unit) => unit !== first)) {
    context.report({ node, messageId: 'second', data: { file, kind, name } })
  }
  if (!first) {
    if (found.every((unit) => unit.kind === 'type')) return
    return context.report({ node: context.sourceCode.ast, messageId: 'file', data: { name: 'something else' } })
  }
  const { node, name, value } = first
  if (suffixes.length && !suffixes.some((suffix) => name.endsWith(suffix))) {
    context.report({ node, messageId: 'suffix', data: { name, suffixes: suffixes.join(' or ') } })
  } else if (name !== base) context.report({ node, messageId: 'file', data: { name } })
  if (value?.type === 'ArrowFunctionExpression') context.report({ node, messageId: 'arrow', data: { name } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkShared(context: Context, { base }: File, found: Unit[]): void {
  const name = base.slice(0, 1).toLowerCase() + base.slice(1)
  const instances = found.filter(({ kind }) => kind === 'instance')
  for (const [i, { node, name: given }] of instances.entries())
    if (i || given !== name) context.report({ node, messageId: 'object', data: { name, base } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkExports(context: Context, { file }: File, found: Unit[]): void {
  const count = found.filter(({ kind, node }) => kind === 'function' && isShown(node)).length
  if (count <= FILE_LIMITS.exports) return
  context.report({
    node: context.sourceCode.ast,
    messageId: 'subjects',
    data: { file, count, most: FILE_LIMITS.exports },
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkStart(context: Context, found: Unit[]): void {
  const effects = found.filter(({ kind }) => kind === 'effect')
  const last = found.at(-1)
  const isStarted = last && /^await start\(\w+\)$/.test(context.sourceCode.getText(last.node))
  const wrong = isStarted ? effects.filter((unit) => unit !== last) : [last]
  for (const unit of wrong) context.report({ node: unit?.node ?? context.sourceCode.ast, messageId: 'start' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkComponent(context: Context, { node, name, value }: Unit): void {
  if (!isFunction(value)) return
  const text = (one: TSESTree.Node): string => context.sourceCode.getText(one)
  const answer = value.returnType?.typeAnnotation
  if (answer && text(answer) === 'ReactNode') context.report({ node: answer, messageId: 'answer' })
  const { length: count } = text(value).match(/\buse[A-Z]\w*(<[^()]*>)?\(/g) ?? []
  if (count > FILE_LIMITS.hooks)
    context.report({ node, messageId: 'hooks', data: { name, count, most: FILE_LIMITS.hooks } })
}

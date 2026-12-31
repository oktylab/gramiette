import type { TSESLint, TSESTree } from '@typescript-eslint/utils'
import { sectionsOf, stepsOf } from '../readers/sections'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Message = 'missing' | 'extra'

type Context = Readonly<TSESLint.RuleContext<Message, []>>

type Used = Set<TSESTree.Comment | undefined>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Section {
  node: TSESTree.Node
  isFirst: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const separators: TSESLint.RuleModule<Message> = {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [],
    messages: {
      missing: 'Put the two separator lines above this (the fixer does it).',
      extra:
        'The two separator lines stand above each class, method, function and longer declaration, and above a group of short ones (the fixer does it).',
    },
  },
  defaultOptions: [],
  create(context) {
    const used: Used = new Set()
    return {
      ClassBody: ({ body }) => {
        for (const [i, node] of body.entries()) {
          const before = body[i - 1]
          const continues = before && isMethod(before) && before.value.type === 'TSEmptyBodyFunctionExpression'
          if (isMethod(node) && !continues) checkSection(context, used, { node, isFirst: i === 0 })
        }
      },
      'Program:exit': (program: TSESTree.Program) => {
        for (const node of sectionsOf(program)) checkSection(context, used, { node, isFirst: false })
        if (context.filename.endsWith('.test.ts'))
          for (const step of stepsOf(program)) checkSection(context, used, step)
        reportExtra(context, used)
      },
    }
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkSection(context: Context, used: Used, { node, isFirst }: Section): void {
  const source = context.sourceCode
  const endOfLast = source.getTokenBefore(node)?.loc.end.line ?? 0
  const comments = source.getCommentsBefore(node).filter((one) => one.loc.start.line > endOfLast)
  const { line, column } = attachedStart(node, comments).loc.start
  const wanted = '/'.repeat(120 - column)
  const above = [line - 2, line - 1].map((n) =>
    comments.find((one) => isSlashes(one) && one.loc.start.line === n && `//${one.value}` === wanted),
  )
  for (const comment of above) used.add(comment)
  const gap = line > 3 ? (source.lines[line - 4] ?? '') : ''
  if (above.every(Boolean) && (isFirst || !gap.trim())) return
  const pad = ' '.repeat(column)
  context.report({
    node,
    messageId: 'missing',
    fix(fixer) {
      const from = source.getIndexFromLoc({ line, column: 0 })
      const kept = withoutSlashes(source.text.slice(0, from))
      const lead = kept ? '\n'.repeat(isFirst ? 1 : 2) : ''
      return fixer.replaceTextRange([kept.length, from], `${lead}${pad}${wanted}\n${pad}${wanted}\n`)
    },
  })
  for (const comment of comments.filter(isSlashes)) used.add(comment)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function attachedStart(node: TSESTree.Node, comments: TSESTree.Comment[]): TSESTree.Node | TSESTree.Comment {
  let start: TSESTree.Node | TSESTree.Comment = node
  for (const comment of comments.toReversed()) {
    if (isSlashes(comment) || comment.loc.end.line < start.loc.start.line - 1) break
    start = comment
  }
  return start
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withoutSlashes(text: string): string {
  const lines = text.trimEnd().split('\n')
  while (lines.length && /^\s*(\/{22,})?$/.test(lines.at(-1) ?? '')) lines.pop()
  return lines.join('\n').trimEnd()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reportExtra(context: Context, used: Used): void {
  const source = context.sourceCode
  const extra = source.getAllComments().filter((comment) => isSlashes(comment) && !used.has(comment))
  for (const [i, comment] of extra.entries()) {
    const { line } = comment.loc.start
    if (extra[i - 1]?.loc.start.line === line - 1) continue
    let last = comment
    for (const next of extra.slice(i + 1)) if (next.loc.start.line === last.loc.start.line + 1) last = next
    const from = source.getIndexFromLoc({ line, column: 0 })
    const to = Math.min(last.range[1] + 1, source.text.length)
    context.report({ node: comment, messageId: 'extra', fix: (fixer) => fixer.removeRange([from, to]) })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isMethod = (node: TSESTree.Node): node is TSESTree.MethodDefinition | TSESTree.TSAbstractMethodDefinition =>
  node.type === 'MethodDefinition' || node.type === 'TSAbstractMethodDefinition'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isSlashes = (comment: TSESTree.Comment): boolean => comment.type === 'Line' && /^\/{20,}$/.test(comment.value)

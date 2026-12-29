const LAST_COLUMN = 120

const isSlashes = (comment) => comment.type === 'Line' && /^\/{20,}$/.test(comment.value)
const lineFor = (column) => '/'.repeat(LAST_COLUMN - column)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const withoutSlashes = (text) => {
  const lines = text.trimEnd().split('\n')
  while (lines.length && /^\s*(\/{22,})?$/.test(lines.at(-1))) lines.pop()
  return lines.join('\n').trimEnd()
}

const hasBlock = (init) =>
  (init?.type === 'ArrowFunctionExpression' || init?.type === 'FunctionExpression') &&
  init.body.type === 'BlockStatement'

const inner = (node) => (node.type.startsWith('Export') && node.declaration ? node.declaration : node)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isFunction = (node) => {
  const unit = inner(node)
  if (unit.type === 'FunctionDeclaration') return true
  return unit.type === 'VariableDeclaration' && unit.declarations.some((d) => hasBlock(d.init))
}

const isMethod = (node) => node.type === 'MethodDefinition'

// `describe('…', …)`, `it.each(…)('…', …)`: the class and the methods of a test file.
const GROUPS = ['describe']
const STEPS = ['it', 'test', 'beforeAll', 'beforeEach', 'afterEach', 'afterAll']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isCallOf(names, node) {
  let callee =
    node.type === 'ExpressionStatement' && node.expression.type === 'CallExpression' && node.expression.callee
  while (callee && callee.type !== 'Identifier') callee = callee.object ?? callee.callee ?? callee.tag
  return Boolean(callee) && names.includes(callee.name)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function membersOf(group) {
  const { body } = group.expression.arguments.at(-1) ?? {}
  return body?.type === 'BlockStatement' ? body.body : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unitsOfTests(program) {
  return program.body
    .filter((node) => isCallOf(GROUPS, node))
    .flatMap((group) => {
      const steps = membersOf(group)
        .map((node, i) => ({ node, isFirst: i === 0 }))
        .filter(({ node }) => isCallOf(STEPS, node) || isFunction(node))
      return [{ node: group, isFirst: false }, ...steps]
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The start of the comments that touch the node from above.
function attachedStart(node, comments) {
  let start = node
  for (const comment of [...comments].reverse()) {
    if (isSlashes(comment) || comment.loc.end.line < start.loc.start.line - 1) break
    start = comment
  }
  return start
}

export default {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [],
    messages: {
      missing: 'Put the two separator lines above this (the fixer does it).',
      extra:
        'Separators stand above classes, methods, tests and their groups, and functions of a file with several (the fixer does it).',
    },
  },
  create(context) {
    const source = context.sourceCode
    const isTest = /\.test\.ts$/.test(context.filename)
    const used = new Set()

    const check = (node, first) => {
      const endOfLast = source.getTokenBefore(node)?.loc.end.line ?? 0
      const comments = source.getCommentsBefore(node).filter((c) => c.loc.start.line > endOfLast)
      const start = attachedStart(node, comments)
      const { line, column } = start.loc.start
      const wanted = lineFor(column)
      const above = [line - 2, line - 1].map((n) =>
        comments.find((c) => isSlashes(c) && c.loc.start.line === n && `//${c.value}` === wanted),
      )
      const gap = line > 3 ? source.lines[line - 4] : ''
      above.forEach((comment) => used.add(comment))
      if (above.every(Boolean) && (first || !gap.trim())) return
      const pad = ' '.repeat(column)
      context.report({
        node,
        messageId: 'missing',
        fix(fixer) {
          const from = source.getIndexFromLoc({ line, column: 0 })
          const kept = withoutSlashes(source.text.slice(0, from))
          const lead = kept ? '\n'.repeat(first ? 1 : 2) : ''
          return fixer.replaceTextRange([kept.length, from], `${lead}${pad}${wanted}\n${pad}${wanted}\n`)
        },
      })
      comments.filter(isSlashes).forEach((comment) => used.add(comment))
    }

    return {
      ClassBody(body) {
        body.body.forEach((member, i) => {
          const before = body.body[i - 1]
          const continues = before?.value?.type === 'TSEmptyBodyFunctionExpression'
          if (isMethod(member) && !continues) check(member, i === 0)
        })
      },
      'Program:exit'(program) {
        const functions = program.body.filter(isFunction)
        const classes = program.body.filter((node) => inner(node).type === 'ClassDeclaration')
        const units = isTest || classes.length || functions.length > 1 ? [...classes, ...functions] : []
        units.forEach((node) => check(node, false))
        if (isTest) unitsOfTests(program).forEach(({ node, isFirst }) => check(node, isFirst))
        const extra = source.getAllComments().filter((comment) => isSlashes(comment) && !used.has(comment))
        extra.forEach((comment, i) => {
          const { line } = comment.loc.start
          if (extra[i - 1]?.loc.start.line === line - 1) return
          let last = comment
          for (const next of extra.slice(i + 1)) if (next.loc.start.line === last.loc.start.line + 1) last = next
          const from = source.getIndexFromLoc({ line, column: 0 })
          const to = Math.min(last.range[1] + 1, source.text.length)
          context.report({ node: comment, messageId: 'extra', fix: (fixer) => fixer.removeRange([from, to]) })
        })
      },
    }
  },
}

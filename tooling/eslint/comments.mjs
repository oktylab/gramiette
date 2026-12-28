const SEPARATOR = /^\/{20,}$/
const ORIGIN = /^Origin: \S.*, \S.*\./
const DIRECTIVE = /^\s*(eslint-|@ts-expect-error|@vitest-environment|prettier-ignore)/

const FORBIDDEN = [
  [/(^|\s)[-=*#~_]{3,}(\s|$)/, 'banner'],
  [/\bdeprecated\b/i, 'deprecated'],
  [/\b[\w[\]-]+\.(tsx?|mjs|css|sql|py)\b|\bsrc\/\w/, 'stale'],
  [/(^|[\s(])#\d{1,5}\b|\bsince v?\d+\.\d/i, 'stale'],
  [/(^|\s)@(?!ts-)[a-z][\w-]*/i, 'person'],
]

const clean = (comment) =>
  comment.value
    .split('\n')
    .map((line) => line.replace(/^\s*\*? ?/, '').trimEnd())
    .filter(Boolean)

const FIELDS = new Set(['TSPropertySignature', 'TSMethodSignature', 'Property', 'TSEnumMember'])

// Line comments on lines that follow each other are one remark.
function remarks(comments) {
  const out = []
  for (const comment of comments) {
    if (comment.type === 'Line' && SEPARATOR.test(comment.value)) continue
    if (DIRECTIVE.test(comment.value)) continue
    const last = out.at(-1)
    const follows = last?.at(-1).type === 'Line' && comment.type === 'Line'
    if (follows && last.at(-1).loc.end.line === comment.loc.start.line - 1) last.push(comment)
    else out.push([comment])
  }
  return out
}

export default {
  meta: {
    type: 'suggestion',
    schema: [{ type: 'object', properties: { most: { type: 'number' } }, additionalProperties: false }],
    messages: {
      header: 'No file headers: the name and the folder say what the file is. Move a reason to the line it explains.',
      banner: 'No banners: if the file needs chapters, it is several files.',
      deprecated: 'Delete the thing instead of calling it deprecated.',
      stale: 'No file names, tickets or versions: they go stale. Say the reason itself, or nothing.',
      person: 'No names of people or tags. Say the reason itself, or nothing.',
      long: 'At most {{most}} lines: say the reason, and give the piece a name for the rest.',
      block: 'Only a field takes /** */, for its unit, format or exception. Here use //, and only for a reason.',
    },
  },
  create(context) {
    const most = context.options[0]?.most ?? 3
    const source = context.sourceCode

    const fieldBelow = (comment) => {
      const token = source.getTokenAfter(comment)
      let node = token && source.getNodeByRangeIndex(token.range[0])
      while (node && node.range[0] === token.range[0] && !FIELDS.has(node.type)) node = node.parent
      return !!node && FIELDS.has(node.type)
    }

    const isHeader = (remark) => {
      const { body } = source.ast
      const last = remark.at(-1)
      const at = body.findIndex((node) => last.range[0] < node.range[0])
      if (at < 0) return body.length === 0
      if (!body.slice(0, at).every((node) => node.directive)) return false
      const below = body[at]
      if (below.directive || /^(ImportDeclaration|ExportAllDeclaration)$/.test(below.type)) return true
      return source.getTokenAfter(last).loc.start.line > last.loc.end.line + 1
    }

    return {
      Program() {
        for (const remark of remarks(source.getAllComments())) {
          const lines = remark.flatMap(clean)
          const text = lines.join('\n')
          const node = remark[0]
          if (ORIGIN.test(text)) {
            if (lines.length > most * 2) context.report({ node, messageId: 'long', data: { most: most * 2 } })
            continue
          }
          if (isHeader(remark)) {
            context.report({ node, messageId: 'header' })
            continue
          }
          const [, messageId] = FORBIDDEN.find(([pattern]) => pattern.test(text)) ?? []
          if (messageId) context.report({ node, messageId })
          if (lines.length > most) context.report({ node, messageId: 'long', data: { most } })
          if (node.type === 'Block' && node.value.startsWith('*') && !fieldBelow(node)) {
            context.report({ node, messageId: 'block' })
          }
        }
      },
    }
  },
}

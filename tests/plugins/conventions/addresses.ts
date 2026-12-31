import ts from 'typescript'
import { lineOf, list, nodesOf, parse, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Contract: the first word of an address is the name of its contract, and so is the name of the file',
  'Form: behind the contract stand at most one key in brackets and one word, in lowercase and joined by hyphens',
  'Method: a word is asked for with GET or done with POST, and POST without a word has no key',
  'Name: an endpoint is called after the word of its address, and list, get, add, save, change or remove without one',
  'Added: add answers 201, and nothing else does',
  'Answer: one field is called item or items, and more than one have a schema with a name',
  'Written: add, save and change answer with the item or Done',
  'Once: an address is written in its contract and nowhere else',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const DAYS = 'src/shared/schemas/diary/days.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const daysWith = (name: string, spec: string): Record<string, string> => ({
  [DAYS]: `export const days = {\n  ${name}: endpoint({ ${spec} }),\n}\n`,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  daysWith('get', "method: 'GET', path: '/api/v1/me/[date]', answer: DayInfo"),
  daysWith('note', "method: 'GET', path: '/api/v1/days/[date]/parts/note', answer: DayInfo"),
  daysWith('note', "method: 'PUT', path: '/api/v1/days/[date]/note', answer: Done"),
  daysWith('save', "method: 'PATCH', path: '/api/v1/days/[date]', answer: Done"),
  daysWith('add', "method: 'POST', path: '/api/v1/days', answer: Done"),
  daysWith('get', "method: 'GET', path: '/api/v1/days/[date]', answer: z.object({ day: DayInfo })"),
  daysWith('save', "method: 'PUT', path: '/api/v1/days/[date]', answer: DayInfo"),
  { 'src/frontend/services/phone/phoneShare.ts': "export const all = () => ask('/api/v1/days')\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ADDRESS = /^\/api\/v1\/([a-z]+(?:-[a-z]+)*)(\/\[[a-z]+\])?(?:\/([a-z]+(?:-[a-z]+)*))?$/

const PLAIN: Record<string, string> = { POST: 'add', PUT: 'save', PATCH: 'change', DELETE: 'remove' }

const HOLDS_ADDRESSES = /^src\/shared\/(schemas\/|core\/endpoint\.ts$)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Endpoint {
  at: string
  file: string
  contract: string
  name: string
  method: string
  path: string
  status: string
  answer: ts.Expression | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const problems = (root: string): string[] => [
  ...list(root, 'src/shared/schemas/**/*.ts').flatMap((file) => {
    const source = parse(root, file)
    return endpointsOf(source).flatMap((one) => [...addressProblems(one, source), ...answerProblems(one, source)])
  }),
  ...list(root, 'src/**/*.{ts,tsx}', 'tooling/**/*.ts')
    .filter((file) => !HOLDS_ADDRESSES.test(file) && read(root, file).includes('/api/v1'))
    .map((file) => `${file}: writes an address: take it from the contract, with ask or pathTo`),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function endpointsOf(source: ts.SourceFile): Endpoint[] {
  return nodesOf(source)
    .filter(ts.isPropertyAssignment)
    .flatMap(({ name, initializer, parent: { parent: contract } }) => {
      if (!ts.isCallExpression(initializer) || initializer.expression.getText() !== 'endpoint') return []
      const [spec] = initializer.arguments
      if (!spec || !ts.isObjectLiteralExpression(spec) || !ts.isVariableDeclaration(contract)) return []
      const valueOf = (key: string): ts.Expression | undefined =>
        spec.properties.filter(ts.isPropertyAssignment).find((one) => one.name.getText() === key)?.initializer
      const textOf = (key: string): string => valueOf(key)?.getText().replaceAll("'", '') ?? ''
      return {
        at: `${source.fileName}:${lineOf(source, name)}`,
        file: source.fileName,
        contract: contract.name.getText(),
        name: name.getText(),
        method: textOf('method'),
        path: textOf('path'),
        status: textOf('status'),
        answer: valueOf('answer'),
      }
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addressProblems(
  { at, file, contract, name, method, path, status, answer }: Endpoint,
  source: ts.SourceFile,
): string[] {
  const [, first, key, word] = ADDRESS.exec(path) ?? []
  if (!first) return [`${at}: ${path} is no address: /api/v1/, the contract, then at most one [key] and one word`]
  if (first !== kebab(contract) || !file.endsWith(`/${contract}.ts`))
    return [`${at}: ${path} begins with another word than its contract: file, contract and address have one name`]
  if (word ? !['GET', 'POST'].includes(method) : method === 'POST' && key)
    return [
      `${at}: ${method} ${path}: ${word ? 'GET asks for a word and POST does it' : 'POST to one thing names what is done'}`,
    ]
  const asked = !key && lists(answer, source) ? 'list' : 'get'
  const right = word ? camel(word) : (PLAIN[method] ?? asked)
  return [
    ...(name === right ? [] : [`${at}: ${method} ${path} is called ${right}, not ${name}`]),
    ...((status === '201') === (right === 'add')
      ? []
      : [`${at}: ${contract}.${name}: status 201 is for add alone, always`]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function answerProblems({ at, contract, name, method, path, answer }: Endpoint, source: ts.SourceFile): string[] {
  const isInline = answer && !ts.isIdentifier(answer)
  const fields = fieldsOf(answer, source)
  const [field = ''] = fields
  const isOne = fields.length === 1 && ['item', 'items'].includes(field)
  const isWritten = ['POST', 'PUT', 'PATCH'].includes(method) && !ADDRESS.exec(path)?.[3]
  return [
    ...(fields.length === 1 && !isOne ? [`${at}: ${contract}.${name} answers ${field}: call it item, or items`] : []),
    ...(fields.length > 1 && isInline ? [`${at}: ${contract}.${name} answers several fields: give them a schema`] : []),
    ...(isWritten && field !== 'item' && answer?.getText() !== 'Done'
      ? [`${at}: ${contract}.${name} writes: answer with { item } or Done`]
      : []),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const lists = (answer: ts.Expression | undefined, source: ts.SourceFile): boolean =>
  fieldsOf(answer, source).includes('items')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fieldsOf(answer: ts.Expression | undefined, source: ts.SourceFile): string[] {
  if (!answer) return []
  if (ts.isIdentifier(answer)) {
    const declared = nodesOf(source).find(
      (node): node is ts.VariableDeclaration => ts.isVariableDeclaration(node) && node.name.getText() === answer.text,
    )
    return declared?.initializer ? fieldsOf(declared.initializer, source) : []
  }
  if (!ts.isCallExpression(answer) || answer.expression.getText() !== 'z.object') return []
  const [fields] = answer.arguments
  return fields && ts.isObjectLiteralExpression(fields) ? fields.properties.map((one) => one.name?.getText() ?? '') : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const kebab = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

const camel = (word: string): string => word.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

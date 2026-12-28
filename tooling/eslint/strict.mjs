const EMPTY_STORE = 'NewExpression[callee.name=/^(Map|Set|WeakMap)$/][arguments.length=0]'
const NO_STATE =
  'No state in a module: it hides and outlives a test. Give it to a class that the scope or the page holds.'

const STATE = [
  { selector: 'Program > VariableDeclaration[kind="let"]', message: NO_STATE },
  { selector: 'Program > ExportNamedDeclaration > VariableDeclaration[kind="let"]', message: NO_STATE },
  { selector: `Program > VariableDeclaration > VariableDeclarator > ${EMPTY_STORE}`, message: NO_STATE },
  {
    selector: `Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ${EMPTY_STORE}`,
    message: NO_STATE,
  },
]

const COLOUR = {
  selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b|\\brgba?\\(|\\bhsla?\\(/]',
  message: 'Use a variable of globals.css instead of a colour of its own.',
}

// ESLint keeps only the last `no-restricted-syntax` of a file, so both kinds come from here.
export const syntax = ({ stateless = false, painted = true }) => [
  ...(stateless ? STATE : []),
  ...(painted ? [] : [COLOUR]),
]

export const STRICT = {
  'own/comments': 'error',
  'react/no-multi-comp': ['error', { ignoreStateless: false }],
  'max-lines': ['error', { max: 250 }],
  'max-lines-per-function': ['error', { max: 60, skipBlankLines: true }],
  'max-depth': ['error', 3],
  'max-params': ['error', 4],
  complexity: ['error', 15],
  'no-nested-ternary': 'error',
  'no-sequences': ['error', { allowInParentheses: false }],
  'one-var': ['error', 'never'],
}

export const STRICT_TYPED = {
  '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
  '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-misused-promises': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-unnecessary-condition': 'error',
  '@typescript-eslint/no-unnecessary-type-assertion': 'error',
  '@typescript-eslint/no-unsafe-argument': 'error',
  '@typescript-eslint/no-unsafe-assignment': 'error',
  '@typescript-eslint/no-unsafe-call': 'error',
  '@typescript-eslint/no-unsafe-member-access': 'error',
  '@typescript-eslint/no-unsafe-return': 'error',
  '@typescript-eslint/switch-exhaustiveness-check': 'error',
  '@typescript-eslint/member-ordering': [
    'error',
    {
      default: [
        'static-field',
        'instance-field',
        'constructor',
        ['public-static-method', 'public-get', 'public-set', 'public-method'],
        ['protected-get', 'protected-set', 'protected-method'],
        ['private-get', 'private-set', 'private-method', '#private-method'],
      ],
    },
  ],
}

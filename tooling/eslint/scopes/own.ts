import type { TSESLint } from '@typescript-eslint/utils'
import { accessPlugin } from '../readers/accessPlugin'
import { comments } from '../rules/comments'
import { fileKind } from '../rules/file-kind'
import { fixedValues } from '../rules/fixed-values'
import { noDash } from '../rules/no-dash'
import { props } from '../rules/props'
import { separators } from '../rules/separators'
import { transactionScope } from '../rules/transaction-scope'
import { writtenText } from '../rules/written-text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ownPlugin = (): TSESLint.FlatConfig.Plugin => ({
  rules: {
    ...accessPlugin().filled,
    comments,
    'file-kind': fileKind,
    'fixed-values': fixedValues,
    'no-dash': noDash,
    props,
    separators,
    'transaction-scope': transactionScope,
    'written-text': writtenText,
  },
})

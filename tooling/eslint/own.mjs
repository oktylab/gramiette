import comments from './comments.mjs'
import fileKind from './file-kind.mjs'
import noDash from './no-dash.mjs'
import separators from './separators.mjs'
import transactionScope from './transaction-scope.mjs'
import writtenText from './written-text.mjs'

export default {
  rules: {
    comments,
    'file-kind': fileKind,
    'no-dash': noDash,
    separators,
    'transaction-scope': transactionScope,
    'written-text': writtenText,
  },
}

import classFile from './class-file.mjs'
import comments from './comments.mjs'
import separators from './separators.mjs'
import transactionScope from './transaction-scope.mjs'
import writtenText from './written-text.mjs'

export default {
  rules: {
    'class-file': classFile,
    comments,
    separators,
    'transaction-scope': transactionScope,
    'written-text': writtenText,
  },
}

import classFile from './class-file.mjs'
import comments from './comments.mjs'
import noDash from './no-dash.mjs'
import separators from './separators.mjs'
import transactionScope from './transaction-scope.mjs'
import writtenText from './written-text.mjs'

export default {
  rules: {
    'class-file': classFile,
    comments,
    'no-dash': noDash,
    separators,
    'transaction-scope': transactionScope,
    'written-text': writtenText,
  },
}

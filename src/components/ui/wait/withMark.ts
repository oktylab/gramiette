import { PLACE, WAIT_MARK } from './withMark.const'

// One logo in a place, in the first chart or ring of it, or alone where nothing is known yet. Over the lines of a list it
// would only be noise.
export const withMark = (html: string): string => (html ? html.replace(PLACE, WAIT_MARK) : WAIT_MARK)

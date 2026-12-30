import { MARK } from '@/config/mark'

// Where a look has room for it.
export const PLACE = '<span class="waitmark"></span>'
const VIEW = '12 10 232 232'
const [first, second, third, needle] = MARK
const BESIDE = [first, second, third].map(({ path, strength }) => `<path d="${path}" fill-opacity="${strength}"/>`)
// The logo, small and dim: its needle swings, and the marks beside it come and go. Two pictures, so that the graphics part
// of the phone moves them alone.
export const WAIT_MARK =
  `<span class="waitmark"><svg viewBox="${VIEW}">${BESIDE.join('')}</svg>` +
  `<svg viewBox="${VIEW}"><path d="${needle.path}"/></svg></span>`

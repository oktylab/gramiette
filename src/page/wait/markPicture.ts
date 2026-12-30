import { MARK } from '@/config/mark'

const SHAPES = MARK.map(({ path, strength }) => `<path fill-opacity="${strength}" d="${path}"/>`).join('')

export const MARK_PICTURE = `<svg viewBox="12 10 232 232" fill="currentColor" aria-hidden="true">${SHAPES}</svg>`

import { whereabouts } from './Whereabouts'

export const isFinding = (): boolean => whereabouts.now().acc === null

export const isPlaceOff = (): boolean => whereabouts.now().isOff === true

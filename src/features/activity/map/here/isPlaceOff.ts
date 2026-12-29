import { whereabouts } from '@/page/recording/Whereabouts'

export const isPlaceOff = (): boolean => whereabouts.now().isOff === true

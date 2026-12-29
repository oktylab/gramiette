import { whereabouts } from '@/page/recording/Whereabouts'

export const hasPlace = (): boolean => !!whereabouts.now().place

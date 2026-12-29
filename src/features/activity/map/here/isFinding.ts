import { whereabouts } from '@/page/recording/Whereabouts'

// The phone has not said yet where it is now.
export const isFinding = (): boolean => whereabouts.now().acc === null

import { shownArea } from '@/page/map/offline/shownArea'
import { whereabouts } from '@/page/recording/Whereabouts'

// There is something to show: where somebody is, or the place they asked to see.
export const hasPlace = (): boolean => !!(whereabouts.now().place ?? shownArea.now())

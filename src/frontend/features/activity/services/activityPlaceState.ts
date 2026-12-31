import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const isFinding = (): boolean => recorderWhereabouts.now().acc === null

export const isPlaceOff = (): boolean => recorderWhereabouts.now().isOff === true

export const hasPlace = (): boolean => !!(recorderWhereabouts.now().place ?? mapPicked.shown.now())

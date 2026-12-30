import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { type View, VIEWS } from './views'

export const useView = (): [View, (view: View) => void] => useStoredChoice('portion.addView', VIEWS, 'recent')

import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { VIEWS } from './useView.const'

export type View = (typeof VIEWS)[number]

export const useView = (): [View, (view: View) => void] => useStoredChoice('portion.addView', VIEWS, 'recent')

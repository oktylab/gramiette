import { useStoredChoice } from '@/page/storage/useStoredChoice'

export const VIEWS = ['recent', 'favourites'] as const
export type View = (typeof VIEWS)[number]

export const useView = (): [View, (view: View) => void] => useStoredChoice('portion.addView', VIEWS, 'recent')

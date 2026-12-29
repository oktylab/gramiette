import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/gestures/pages/address'

export const goToDay = (date: string): void => setAddress(date === localISO() ? '/' : `/?date=${date}`)

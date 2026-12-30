import { localISO } from '@/page/format/days'
import { setAddress } from '@/page/address/address'

export const goToDay = (date: string): void => setAddress(date === localISO() ? '/' : `/?date=${date}`)

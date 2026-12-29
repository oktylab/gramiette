import { useEffect } from 'react'
import type { DiaryDay } from '@/contracts/diary'
import { syncDayToHealth } from '@/page/native/health/health'

// Health Connect, when it is on, follows the day that is shown.
export function useHealthCopy(day: DiaryDay | undefined): void {
  useEffect(() => {
    if (day) void syncDayToHealth(day)
  }, [day])
}

import { useMutation } from '@tanstack/react-query'
import { type RefObject, useRef } from 'react'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { useApp } from '@/frontend/hooks/app/useApp'
import { energyQueries } from '@/frontend/queries/energyQueries'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { isBackup, isWrongFile, restart, restoreFile } from '@/frontend/services/phone/phoneRestoreFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface PhoneRestoring {
  file: File
  isCounted: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface PhoneRestore {
  input: RefObject<HTMLInputElement | null>
  now: PhoneRestoring | null
  isOver: boolean
  choose: () => void
  begin: (file: File) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function usePhoneRestore(): PhoneRestore {
  const { t } = useApp()
  const input = useRef<HTMLInputElement>(null)
  const { mutate, isPending, isSuccess, variables } = useMutation({
    mutationFn: ({ file }: PhoneRestoring) => restoreFile(file),
    meta: { invalidates: QUERY_OUTDATES.nothing, isQuiet: true },
    onSuccess: (_nothing, _file, _shown, { client }) => {
      noticeToasts.show(t('you.restore.done'))
      void client.prefetchQuery({ ...energyQueries.targets(clockCalendar.localISO()), staleTime: 0 })
      restart()
    },
    onError: (error) =>
      noticeToasts.show(isWrongFile(error) ? t('you.restore.wrong.error') : apiErrorText(error, t), { bad: true }),
  })

  return {
    input,
    now: isPending ? variables : null,
    isOver: isSuccess,
    choose: () => input.current?.click(),
    begin: (file) =>
      void isBackup(file).then(
        (isCounted) => mutate({ file, isCounted }),
        () => mutate({ file, isCounted: false }),
      ),
  }
}

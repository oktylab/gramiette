import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiButton, UiEmpty, UiSheetFoot } from '@/frontend/components/ui'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { exportSizeText } from '@/frontend/utils/export/exportSizeText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { type PhoneFile, saveFile, shareFile } from '@/frontend/services/phone/phoneShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ExportMadeProps {
  file: PhoneFile
  onSaved: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ExportMade({ file, onSaved }: ExportMadeProps): ReactElement {
  const { t, fmt } = useApp()
  const meta = { invalidates: QUERY_OUTDATES.nothing }
  const { mutate: share, isPending: isSharing } = useMutation({ meta, mutationFn: shareFile })
  const { mutate: save, isPending: isSaving } = useMutation({
    meta,
    mutationFn: saveFile,
    onSuccess: (isSaved) => {
      if (!isSaved) return
      noticeToasts.show(t('you.export.saved'))
      onSaved()
    },
  })
  return (
    <>
      <div className="grid min-h-[60dvh] grid-cols-1 place-items-center">
        <UiEmpty icon="file" title={<span className="wrap-anywhere">{file.name}</span>}>
          {exportSizeText(file.bytes, t, fmt)}
        </UiEmpty>
      </div>
      <UiSheetFoot label={t('common.save')} isOff={isSaving || isSharing} onGo={() => save(file)}>
        {!file.content && (
          <UiButton isOff={isSaving || isSharing} onClick={() => share(file)}>
            {t('you.export.share')}
          </UiButton>
        )}
      </UiSheetFoot>
    </>
  )
}

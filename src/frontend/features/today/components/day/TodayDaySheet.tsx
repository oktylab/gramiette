import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { LETTERS } from '@/shared/config/foods/limits'
import { DAY_STATUSES, DAY_TAGS, type DayTag } from '@/shared/enums/days'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import { filled } from '@/shared/utils/text'
import { UiChoice, UiEmojiPicture, UiNoteField, UiSheet, UiInfoButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { todayCounted } from '@/frontend/features/today/utils/todayCounted'
import { TODAY_TAG_PICTURES } from '@/frontend/features/today/config/today'
import { useUiEmojiChoice } from '@/frontend/hooks/ui/useUiEmojiChoice'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { diaryMutations } from '@/frontend/queries/diaryMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDaySheetProps {
  day: DiaryDay
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDaySheet({ day, onClose }: TodayDaySheetProps): ReactElement {
  const { t, user } = useApp()
  const { date, day: info } = day
  const { status, tags: chosen } = info
  const { mutate: save } = useMutation(diaryMutations.changeDay(date))
  const { placeOf, move } = useUiEmojiChoice()
  const [note, setNote] = useState(info.note ?? '')
  const tags = DAY_TAGS.filter((tag) => tag !== 'period' || user.sex !== 'male' || info.tags.includes(tag))

  function toggle(tag: DayTag): void {
    const isOn = chosen.includes(tag)
    save({ tags: isOn ? chosen.filter((other) => other !== tag) : [...chosen, tag] })
    if (!isOn) move(tag)
  }

  function close(): void {
    if (note.trim() !== (info.note ?? '')) save({ note: filled(note) })
    onClose()
  }

  return (
    <UiSheet isOpen onClose={close} title={t('today.menu.day')}>
      <div className="mt-4 mb-12 flex items-center gap-8 text-17 font-650">
        {t('today.day.different')}
        <UiInfoButton title={t('today.day.different')} wiki="water-weight" more={t('today.day.wiki')}>
          {t('today.day.different.info')}
        </UiInfoButton>
      </div>
      <UiChoice
        look="tiles"
        label={t('today.day.different')}
        options={tags.map((tag) => ({
          label: (
            <>
              <UiEmojiPicture name={TODAY_TAG_PICTURES[tag]} look="line" place={placeOf(tag)} />
              {t(`today.tag.${tag}`)}
            </>
          ),
          isOn: chosen.includes(tag),
          onPick: () => toggle(tag),
        }))}
        isMany
      />
      <div className="mt-32 mb-12 text-17 font-650">{t('today.day.logged')}</div>
      <UiChoice
        label={t('today.day.logged')}
        options={uiChoices(
          DAY_STATUSES.map((value) => ({ value, label: t(`today.day.${value}`) })),
          todayCounted({ status }, day.totals),
          (next) => save({ status: next }),
        )}
      />
      <div className="mt-32">
        <UiNoteField label={t('today.note')} maxLength={LETTERS.dayNote} value={note} onChange={setNote} />
      </div>
    </UiSheet>
  )
}

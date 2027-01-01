import { type ReactElement, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { uiStayAboveKeyboard } from '@/frontend/services/ui/uiStayAboveKeyboard'
import { type NoticeToast, noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { GestureThrownToast } from '@/frontend/services/gestures/GestureThrownToast'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiToastProps {
  toast: NoticeToast
  picture: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiToast({ toast: { about, text, icon = 'check', bad, action }, picture }: UiToastProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => (ref.current ? uiStayAboveKeyboard(ref.current) : undefined), [])
  useEffect(() => {
    const thrown = ref.current && new GestureThrownToast(ref.current, () => noticeToasts.remove())
    return () => thrown?.stop()
  }, [])

  function act(): void {
    phoneHaptics.feel()
    noticeToasts.remove()
    action?.run()
  }

  return (
    <div
      ref={ref}
      className="fixed inset-s-[calc(20px+var(--spacing-safe-l)+var(--spacing-rail))] inset-e-[calc(20px+var(--spacing-safe-r))] bottom-[calc(var(--above)+var(--keys,0px)+8px)] z-80 mx-auto flex min-h-56 max-w-400 animate-toast touch-none items-center gap-12 rounded-sheet bg-float py-6 ps-20 pe-6 text-label shadow-float [--icon:1.25rem] data-closing:animate-toast-out"
      data-toast=""
      data-appears=""
      role={bad ? 'alert' : 'status'}
      onPointerEnter={() => noticeToasts.hold()}
      onPointerDown={() => noticeToasts.hold()}
      onPointerLeave={() => noticeToasts.resume()}
      onPointerCancel={() => noticeToasts.resume()}
      onFocus={() => noticeToasts.hold()}
      onBlur={() => noticeToasts.resume()}
      onKeyDown={({ key }) => key === 'Escape' && noticeToasts.remove()}
      onClick={() => noticeToasts.remove()}
    >
      {picture || <UiIcon name={bad ? 'warning' : icon} look={bad ? 'danger' : 'plain'} />}
      <span className="grid min-w-0 flex-1 py-4 leading-1.25">
        {about && <b className="line-clamp-2 font-600">{about}</b>}
        <span className={about && 'text-14 text-label-2'}>{text}</span>
      </span>
      {action && (
        <button
          type="button"
          className="min-h-44 min-w-44 flex-none rounded-pill px-16 font-650 text-accent-text"
          data-press="now"
          onClick={act}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}

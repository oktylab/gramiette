import { type ReactElement, useEffect, useLayoutEffect, useRef } from 'react'
import { type Toast, toasts } from '@/page/app/toasts'
import { ThrownToast } from '@/page/gestures/ThrownToast'
import { haptic } from '@/page/native/haptics'
import { Icon } from '@/components/ui/icon/Icon'
import { stayAboveKeyboard } from '@/components/ui/sheet/stayAboveKeyboard'

// A tap beside its button sends it away, and so does a finger that throws it left, right or down.
export function ToastCard({ toast: { about, text, icon = 'check', bad, action } }: { toast: Toast }): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => (ref.current ? stayAboveKeyboard(ref.current) : undefined), [])
  useEffect(() => {
    const thrown = ref.current && new ThrownToast(ref.current, () => toasts.remove())
    return () => thrown?.stop()
  }, [])

  function act(): void {
    haptic()
    toasts.remove()
    action?.run()
  }

  return (
    <div
      ref={ref}
      className={bad ? 'toast bad' : 'toast'}
      role={bad ? 'alert' : 'status'}
      onPointerEnter={() => toasts.hold()}
      onPointerDown={() => toasts.hold()}
      onPointerLeave={() => toasts.resume()}
      onPointerCancel={() => toasts.resume()}
      onClick={() => toasts.remove()}
    >
      <Icon name={bad ? 'warning' : icon} />
      <span className="toast-msg">
        {about && <b className="toast-of clamp">{about}</b>}
        <span>{text}</span>
      </span>
      {action && (
        <button type="button" className="toast-act" onClick={act}>
          {action.icon && <Icon name={action.icon} />}
          {action.label}
        </button>
      )}
    </div>
  )
}

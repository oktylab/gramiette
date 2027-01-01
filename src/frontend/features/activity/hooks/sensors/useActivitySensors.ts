import { useState } from 'react'
import { useUiLayer } from '@/frontend/hooks/ui/useUiLayer'
import type { ActivitySeenThen, ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivitySensors(): ActivitySensorsShown {
  const [isOpen, setIsOpen] = useState(false)
  const [seen, setSeen] = useState<ActivitySeenThen | null>(null)
  useUiLayer(isOpen, () => setIsOpen(false))
  return { isOpen, seen: isOpen ? seen : null, onSeen: setSeen, turn: () => setIsOpen(!isOpen) }
}

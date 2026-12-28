import { useStoredChoice } from '@/page/storage/useStoredChoice'

export const WEIGHT_PERIODS = ['30', '90', '365', 'all', 'goal'] as const
export type WeightPeriod = (typeof WEIGHT_PERIODS)[number]

const ON_OFF = ['on', 'off'] as const

export interface Choice {
  isOn: boolean
  toggle: () => void
}

export interface WeightChoices {
  period: WeightPeriod
  setPeriod: (period: WeightPeriod) => void
  /** the trend as the big number, not the scale */
  leadsWithTrend: Choice
  dots: Choice
  forecast: Choice
  /** how far a weight that is held may move, as a share */
  margin: number
}

export function useWeightChoices(): WeightChoices {
  const [period, setPeriod] = useStoredChoice('app-weight-period', WEIGHT_PERIODS, '30')
  const [lead, setLead] = useStoredChoice('app-weight-lead', ['trend', 'scale'], 'trend')
  const [dots, setDots] = useStoredChoice('app-weight-dots', ON_OFF, 'on')
  const [ahead, setAhead] = useStoredChoice('app-weight-ahead', ON_OFF, 'on')
  const [margin] = useStoredChoice('app-weight-range', ['1', '2', '3'], '1')
  return {
    period,
    setPeriod,
    leadsWithTrend: { isOn: lead === 'trend', toggle: () => setLead(lead === 'trend' ? 'scale' : 'trend') },
    dots: { isOn: dots === 'on', toggle: () => setDots(dots === 'on' ? 'off' : 'on') },
    forecast: { isOn: ahead === 'on', toggle: () => setAhead(ahead === 'on' ? 'off' : 'on') },
    margin: Number(margin) / 100,
  }
}

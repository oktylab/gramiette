import { RECORDER_SENSORS } from '@/frontend/config/recorder/recorderSensors'
import type { Fixed } from '@/shared/core/fixed'
import type { ActivityChart } from '@/frontend/features/activity/schemas/activityCharts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PLACE_CHARTS: Fixed<ActivityChart[]> = RECORDER_SENSORS.map(({ provider, ...sensor }) => ({
  ...sensor,
  of: provider,
  look: 'spots',
  says: 'height',
  leads: ['heard'],
  axis: { upTo: [10, 20, 40, 60, 80, 100, 150, 200, 300, 500, 1000] },
}))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ACTIVITY_CHARTS: Fixed<ActivityChart[]> = [
  {
    of: 'route',
    name: 'activity.line.plain',
    look: 'route',
    says: 'far',
    leads: ['worked'],
    quietAfter: Infinity,
  },
  {
    of: 'speed',
    name: 'activity.line.speed',
    look: 'hill',
    says: 'speed',
    leads: ['worked', 'heard'],
    quietAfter: 20,
    axis: { upTo: [8, 10, 15, 20, 30, 40, 60, 100, 200] },
    wave: 2.1,
  },
  {
    of: 'height',
    name: 'activity.line.height',
    look: 'hill',
    says: 'height',
    leads: ['worked', 'heard'],
    quietAfter: 20,
    axis: { least: 20 },
    wave: 4.4,
  },
  ...PLACE_CHARTS,
  {
    of: 'compass',
    sensors: ['compass'],
    name: 'activity.sensor.compass',
    look: 'line',
    says: 'turn',
    leads: ['heard'],
    quietAfter: 10,
    axis: { least: 190 },
    wave: 3.3,
  },
  {
    of: 'pressure',
    sensors: ['pressure'],
    name: 'activity.sensor.pressure',
    look: 'line',
    says: 'pressure',
    leads: ['heard'],
    quietAfter: 10,
    axis: { least: 2 },
    wave: 0.7,
  },
  {
    of: 'steps',
    sensors: ['stepDetector', 'stepCounter'],
    name: 'activity.sensor.steps',
    look: 'spots',
    says: 'count',
    leads: ['heard'],
    quietAfter: Infinity,
    isCounted: true,
    wave: 2.8,
  },
]

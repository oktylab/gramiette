import { ActivityScreen } from '@/features/activity/ActivityScreen'
import { ProgressScreen } from '@/features/progress/overview/ProgressScreen'
import { Today } from '@/features/today/Today'
import { YouScreen } from '@/features/you/YouScreen'

// The four places of the bar stay open once visited, so they are named here and not only by their own route: the page of
// a route is thrown away as soon as another one is shown.
export const TABS = { '/': Today, '/activity': ActivityScreen, '/progress': ProgressScreen, '/you': YouScreen }

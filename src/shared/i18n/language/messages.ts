import { food } from '@/shared/i18n/messages/screens/food'
import { act } from '@/shared/i18n/messages/screens/activity'
import { library } from '@/shared/i18n/messages/screens/library'
import { checkin } from '@/shared/i18n/messages/screens/checkin'
import { progress } from '@/shared/i18n/messages/screens/progress'
import { setup } from '@/shared/i18n/messages/screens/setup'
import { today } from '@/shared/i18n/messages/screens/today'
import { youBody } from '@/shared/i18n/messages/settings/body'
import { youTransfer } from '@/shared/i18n/messages/settings/transfer'
import { youFood } from '@/shared/i18n/messages/settings/food'
import { youGeneral } from '@/shared/i18n/messages/settings/general'
import { youHelp } from '@/shared/i18n/messages/settings/help'
import { youLook } from '@/shared/i18n/messages/settings/look'
import { youMaps } from '@/shared/i18n/messages/settings/maps'
import { youMaths } from '@/shared/i18n/messages/settings/maths'
import { youMeals } from '@/shared/i18n/messages/settings/meals'
import { you } from '@/shared/i18n/messages/settings/you'
import { youPlan } from '@/shared/i18n/messages/settings/plan'
import { youReminders } from '@/shared/i18n/messages/settings/reminders'
import { common } from '@/shared/i18n/messages/app/common'
import { engineMessages } from '@/shared/i18n/messages/app/engine'
import { shell } from '@/shared/i18n/messages/app/shell'
import { wiki } from '@/shared/i18n/messages/screens/wiki'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const messages = {
  ...food,
  ...act,
  ...library,
  ...checkin,
  ...progress,
  ...setup,
  ...today,
  ...youBody,
  ...youTransfer,
  ...youFood,
  ...youGeneral,
  ...youHelp,
  ...youLook,
  ...youMaps,
  ...youMaths,
  ...youMeals,
  ...you,
  ...youPlan,
  ...youReminders,
  ...common,
  ...engineMessages,
  ...shell,
  ...wiki,
} as const satisfies Record<string, readonly [en: string, fr: string]>

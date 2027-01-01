import { type DefaultError, type UseMutationResult, useMutation } from '@tanstack/react-query'
import type { CorrectedProfile, ProfileInput } from '@/shared/schemas/profile/profile'
import { useApp } from '@/frontend/hooks/app/useApp'
import { type ProfileShown, profileMutations } from '@/frontend/queries/profileMutations'
import { noticeTellCorrection } from '@/frontend/services/notices/noticeTellCorrection'
import { energyMutations } from '@/frontend/queries/energyMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type ProfileChange = UseMutationResult<CorrectedProfile, DefaultError, ProfileInput, ProfileShown>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useProfileChange({ keepsTarget = false } = {}): ProfileChange {
  const { t, fmt } = useApp()
  const { mutate: saveTargets } = useMutation(energyMutations.saveTargets())
  const { mutateAsync: putBack } = useMutation(profileMutations.change({ keepsTarget: true }))
  return useMutation({
    ...profileMutations.change({ keepsTarget }),
    onSuccess: ({ target }, _change, { before }) => {
      if (!target) return
      const { effectiveFrom: date, to, from } = target
      noticeTellCorrection(
        target,
        { t, fmt },
        {
          take: () => saveTargets({ date, ...to }),
          undo: () =>
            void putBack(before).then(
              () => saveTargets({ date, ...from }),
              () => undefined,
            ),
        },
      )
    },
  })
}

import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { RECORDING_SOURCES } from '@/shared/enums/activity'
import { Done, FileInput } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const RecordingOf = z.object({ id: z.guid('activity not found') })

export const Headings = z.object({ t: z.array(z.number()), degrees: z.array(z.number().nullable()) })

export type Headings = z.infer<typeof Headings>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const recordings = {
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/recordings/[id]',
    params: RecordingOf,
    query: z.object({ source: z.enum(RECORDING_SOURCES) }),
    body: FileInput,
    answer: Done,
    errors: ['invalid_input', 'not_found'],
  }),
  headings: endpoint({
    method: 'GET',
    path: '/api/v1/recordings/[id]/headings',
    params: RecordingOf,
    answer: z.object({ item: Headings }),
    errors: ['not_found'],
  }),
}

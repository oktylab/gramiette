export interface Chosen {
  kind: 'recipe' | 'meal' | 'supplement'
  id: string
}

export function pageOf({ kind, id }: Chosen): string {
  if (kind === 'supplement') return `/supplements?product=${id}`
  return `/recipes/${id}${kind === 'meal' ? '?group=1' : ''}`
}

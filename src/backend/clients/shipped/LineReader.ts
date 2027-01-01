import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class LineReader {
  private shared: Partial<NormalizedFood> | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  foods(lines: string[]): NormalizedFood[] {
    return lines.filter(Boolean).flatMap((line) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- the build wrote it from the same type, and checking 18,000 foods would take the phone longer than reading them
      const read: NormalizedFood = JSON.parse(line)
      if (!this.shared) {
        this.shared = read
        return []
      }
      const food = { ...this.shared, ...read }
      return { ...food, sourceUpdatedAt: food.sourceUpdatedAt && new Date(food.sourceUpdatedAt) }
    })
  }
}

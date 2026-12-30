// What was said of the height at one place, in metres above the sea; null by whom said nothing.
export interface HeightSaid {
  /** its number among the places of the phone */
  i: number
  /** seconds since the start */
  t: number
  /** metres gone until here */
  along: number
  /** metres that the place may be off */
  acc: number
  /** by the pressure of the air: only its ups and downs, the weather decides on its level */
  air: number | null
  satellites: number | null
  map: number | null
  /** nothing was gone since the one before */
  isAfterBreak: boolean
}

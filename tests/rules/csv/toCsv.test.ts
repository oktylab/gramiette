import { describe, expect, it } from 'vitest'
import { csvCell, toCsv } from '@/rules/csv/toCsv'

describe('a table as CSV', () => {
  it('has a line for each row, and each line has its end', () => {
    const table = [
      ['food', 'kcal', 'estimated'],
      ['Soup', 88.12349, true],
      ['Broth', null, false],
    ]
    expect(toCsv(table)).toBe('food,kcal,estimated\r\nSoup,88.123,true\r\nBroth,,false\r\n')
    expect(toCsv([])).toBe('')
  })

  it('puts quotes around what a spreadsheet would split, and doubles those inside', () => {
    for (const text of ['salt; pepper', 'salt, pepper', 'salt\r\npepper']) expect(csvCell(text)).toBe(`"${text}"`)
    expect(csvCell('6" roll')).toBe('"6"" roll"')
  })

  it('takes the danger out of a text that a spreadsheet would run', () => {
    for (const text of ['=SUM(A1)', '+49', '-dash', '@home']) expect(csvCell(text)).toBe(`'${text}`)
    expect(csvCell('=A1;B1')).toBe(`"'=A1;B1"`)
    expect(csvCell(-7.5), 'a number is no formula').toBe('-7.5')
  })

  it('leaves the unknown empty, and writes a 0', () => {
    expect([null, undefined, 0].map(csvCell)).toEqual(['', '', '0'])
  })
})

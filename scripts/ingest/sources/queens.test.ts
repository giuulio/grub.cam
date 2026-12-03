import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseQueensMenu } from './queens.ts'

const html = readFileSync(new URL('./fixtures/queens-2026-12-03.html', import.meta.url), 'utf8')

describe("Queens' weekly menu", () => {
  const days = parseQueensMenu(html, '2026-12-03')
  it('dates each meal from the week heading, leaving out brunches with no list', () => {
    expect(days.map((d) => `${d.date} ${d.service}`)).toEqual([
      '2026-11-30 lunch', '2026-11-30 dinner', '2026-12-01 lunch', '2026-12-01 dinner', '2026-12-02 lunch', '2026-12-02 dinner',
      '2026-12-03 lunch', '2026-12-03 dinner', '2026-12-04 lunch', '2026-12-04 dinner', '2026-12-05 dinner', '2026-12-06 dinner',
    ])
  })
  it('reads bracketed diets and keeps a meal note', () => {
    const mon = days[1]
    expect(mon.items[0]).toEqual({ name: 'Sweet & Sour Fried Veg & Tofu', tags: ['vegan', 'vegetarian'] })
    expect(mon.items.find((i) => i.name === 'Chicken Paprikas')?.tags).toEqual(['halal'])
    expect(days[0].items[0]).toMatchObject({ name: 'Soup of the Day', course: 'soup' })
    expect(days[5].note).toBe('Take away only')
  })
  it('a page without its week heading is a failure, not an empty week', () => {
    expect(() => parseQueensMenu('<html><body>Just a moment…</body></html>', '2026-12-03')).toThrow(/Week Commencing/)
  })
})

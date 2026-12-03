import { parse } from 'node-html-parser'
import type { Dish, MenuDay } from '../../schema.ts'
import { WEEKDAYS, addDays, dateNear, todayLondon } from '../lib/dates.ts'
import { fetchText } from '../lib/http.ts'
import type { Adapter } from '../lib/source.ts'
import { cleanName, tagsFromName } from '../lib/tags.ts'

export const QUEENS_MENU = 'https://www.queens.cam.ac.uk/life-at-queens/catering/dining-hall/weekly-menu/'

const MEALS: Record<string, MenuDay['service']> = { breakfast: 'breakfast', brunch: 'brunch', lunch: 'lunch', dinner: 'dinner', supper: 'dinner', formal: 'formal' }

/**
 * Queens' weekly page: "Week Commencing 30th November" (no year: the date nearest today), then a day per accordion
 * panel, each meal a bold "Monday Lunch" over its list. Diets are bracketed before the dish ("(Vegan)", "(V)",
 * "(Halal)"); courses aren't printed, so only the soup and "Assorted Desserts" get one. A meal with no list (Saturday
 * Brunch) is left out; words after the meal ("Dinner – Take Away Only") are its note.
 */
export function parseQueensMenu(html: string, today = todayLondon()): MenuDay[] {
  const root = parse(html)
  const heading = root.querySelectorAll('h2').map((h) => h.text.replace(/\s+/g, ' ').trim()).find((t) => /week commencing/i.test(t))
  const start = heading ? dateNear(heading.replace(/.*week commencing/i, ''), today) : undefined
  if (!start) throw new Error("Queens' page has no \"Week Commencing\" date")
  const startIdx = (new Date(`${start}T12:00:00Z`).getUTCDay() + 6) % 7
  const days: MenuDay[] = []
  for (const panel of root.querySelectorAll('dd.accordion-content')) {
    let day: MenuDay | undefined
    for (const el of panel.childNodes) {
      if (!('tagName' in el)) continue
      const node = el as unknown as ReturnType<typeof parse>
      const text = node.text.replace(/\s+/g, ' ').trim()
      if (node.tagName === 'P') {
        const m = text.match(/^(\w+)\s+(breakfast|brunch|lunch|dinner|supper|formal)\b\s*[–—-]?\s*(.*)$/i)
        const idx = m ? WEEKDAYS.indexOf(m[1].toLowerCase()) : -1
        day = undefined
        if (!m || idx < 0) continue
        const note = m[3].trim()
        day = { date: addDays(start, (idx - startIdx + 7) % 7), service: MEALS[m[2].toLowerCase()], items: [], ...(note ? { note: note[0].toUpperCase() + note.slice(1).toLowerCase() } : {}) }
        days.push(day)
      } else if (node.tagName === 'UL' && day) {
        for (const li of node.querySelectorAll('li')) {
          const { name, tags } = tagsFromName(cleanName(li.text.replace(/\s+/g, ' ')))
          if (!name) continue
          const course: Dish['course'] = /^soup\b/i.test(name) ? 'soup' : /^assorted desserts?$/i.test(name) ? 'dessert' : undefined
          day.items.push({ name, tags, ...(course ? { course } : {}) })
        }
      }
    }
  }
  return days.filter((d) => d.items.length)
}

export const queens: Adapter = {
  async fetch() {
    return { days: parseQueensMenu(await fetchText(QUEENS_MENU)), note: 'This week only; diets as bracketed on the page.' }
  },
}

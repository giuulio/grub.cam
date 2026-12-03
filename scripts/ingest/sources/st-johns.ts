import type { Dish, MenuDay } from '../../schema.ts'
import { fetchJson } from '../lib/http.ts'
import { allergensFromLabels, cleanName, courseFromHeading, tagsFromLabels } from '../lib/tags.ts'
import type { Adapter } from '../lib/source.ts'

// The menu site's own JSON API (menu 1 is the Buttery): https://menu.joh.cam/api/v1/menus/1/weekly
export const ST_JOHNS_API = 'https://menu.joh.cam/api/v1/menus/1/weekly'

type ApiDish = { name: string; dietary?: string[]; allergens?: string[] }
type ApiWeek = {
  data: { days: { date: string; sittings: { sitting: string; courses: Record<string, ApiDish[]> }[] }[] }
}

function serviceOf(sitting: string): MenuDay['service'] | undefined {
  const s = sitting.toLowerCase()
  if (/lunch/.test(s)) return 'lunch'
  if (/dinner|supper/.test(s)) return 'dinner'
  if (/brunch/.test(s)) return 'brunch'
  if (/breakfast/.test(s)) return 'breakfast'
  return undefined
}

export const stJohns: Adapter = {
  async fetch() {
    const week = await fetchJson<ApiWeek>(ST_JOHNS_API)
    const days: MenuDay[] = []
    for (const day of week.data.days) {
      for (const sitting of day.sittings) {
        const service = serviceOf(sitting.sitting)
        if (!service) continue
        const items: Dish[] = []
        for (const [heading, dishes] of Object.entries(sitting.courses)) {
          for (const d of dishes) {
            const name = cleanName(d.name)
            if (!name) continue
            const allergens = allergensFromLabels(d.allergens ?? [])
            items.push({ name, tags: tagsFromLabels(d.dietary ?? []), course: courseFromHeading(heading), ...(allergens.length ? { allergens } : {}) })
          }
        }
        if (items.length) days.push({ date: day.date, service, items })
      }
    }
    return { days }
  },
}

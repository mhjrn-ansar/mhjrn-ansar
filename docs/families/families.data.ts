import { defineLoader } from 'vitepress'
import { readSite, toCard } from '../../scripts/load.ts'

declare const data: { settings: any; areas: any[]; cards: any[] }
export { data }

export default defineLoader({
  watch: ['../../data/site.json'],
  load() {
    const s = readSite()
    return { settings: s.settings, areas: s.areas, cards: s.families.map(toCard) }
  },
})

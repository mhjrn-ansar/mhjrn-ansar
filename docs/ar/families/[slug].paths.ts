import { readSite } from '../../../scripts/load.ts'

export default {
  paths() {
    return readSite().families.map((f: any) => ({ params: { slug: f.id, family: f } }))
  },
}

import { readSite } from '../../scripts/load.ts'

// One page per published family. Nothing to edit here.
export default {
  paths() {
    return readSite().families.map((f: any) => ({ params: { slug: f.id, family: f } }))
  },
}

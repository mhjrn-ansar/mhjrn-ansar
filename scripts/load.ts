// Used by VitePress pages to read the data prepared by scripts/prepare.ts
import fs from 'node:fs'
import path from 'node:path'

export function readSite(): any {
  const file = path.resolve(process.cwd(), 'data/site.json')
  if (!fs.existsSync(file)) throw new Error('data/site.json is missing. Run: npm run prepare-data')
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

// Small version of a family, for cards and the directory (keeps pages light).
export function toCard(f: any) {
  return { id: f.id, featured: f.featured, help: f.help, name: f.name, area: f.area, size: f.size, intro: f.intro, photo: f.photo, thumb: f.thumb || null, updated: f.updated }
}

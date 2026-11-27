import fs from 'node:fs'
import path from 'node:path'

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

// Google Drive "share" links do not work inside <img>. Convert to a direct download link.
export function driveToDirect(url: string): string {
  if (!/drive\.google\.com/.test(url)) return url
  const id = url.match(/\/d\/([\w-]+)/)?.[1] ?? url.match(/[?&]id=([\w-]+)/)?.[1]
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : url
}

// Downloads the photo into docs/public/images/families and returns the site path.
// If the download fails, the previous copy (if any) is kept.
export async function downloadPhoto(id: string, url: string): Promise<string | null> {
  const dir = path.join(process.cwd(), 'docs/public/images/families')
  fs.mkdirSync(dir, { recursive: true })
  const existing = fs.readdirSync(dir).find((f) => f.startsWith(id + '.'))
  try {
    const res = await fetch(driveToDirect(url), { redirect: 'follow' })
    const type = (res.headers.get('content-type') || '').split(';')[0]
    if (!res.ok || !EXT[type]) throw new Error(`not an image (${res.status} ${type})`)
    const file = `${id}.${EXT[type]}`
    fs.writeFileSync(path.join(dir, file), Buffer.from(await res.arrayBuffer()))
    return `/images/families/${file}`
  } catch (e) {
    if (existing) {
      console.warn(`  ! Photo for "${id}" could not be downloaded; keeping the previous copy.`)
      return `/images/families/${existing}`
    }
    console.warn(`  ! Photo for "${id}" skipped: ${(e as Error).message}. Is the Drive link set to "Anyone with the link"?`)
    return null
  }
}

// The picture YouTube shows for a video. We save a copy into docs/public/images/thumbs so visitors load it from our own site.
export async function downloadThumb(videoId: string): Promise<string | null> {
  const dir = path.join(process.cwd(), 'docs/public/images/thumbs')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${videoId}.jpg`)
  const site = `/images/thumbs/${videoId}.jpg`
  if (fs.existsSync(file)) return site
  try {
    const res = await fetch(`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, { signal: AbortSignal.timeout(10000) })
    const bytes = Buffer.from(await res.arrayBuffer())
    if (!res.ok || !(res.headers.get('content-type') || '').startsWith('image/') || bytes.length < 1500) throw new Error('no thumbnail')
    fs.writeFileSync(file, bytes)
    return site
  } catch {
    return null
  }
}

// Reads the Google Sheet (published as CSV), checks it, and saves data/site.json.
// Run automatically before "npm run dev" and "npm run build".
import fs from 'node:fs'
import path from 'node:path'
import { parseCsv } from './csv.ts'
import { cleanNumber } from './contact.ts'
import { downloadPhoto, downloadThumb } from './images.ts'
import { rowsToFaq } from './faq.ts'

const root = process.cwd()
const OUT = path.join(root, 'data/site.json')

function loadDotEnv() {
  const f = path.join(root, '.env')
  if (!fs.existsSync(f)) return
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
loadDotEnv()

const SOURCES = {
  families: process.env.SHEET_FAMILIES_CSV,
  members: process.env.SHEET_MEMBERS_CSV,
  lists: process.env.SHEET_LISTS_CSV,
  settings: process.env.SHEET_SETTINGS_CSV,
}
const useSample = Object.values(SOURCES).every((v) => !v)

async function getCsv(name: keyof typeof SOURCES) {
  if (useSample) return fs.readFileSync(path.join(root, 'data/sample', name + '.csv'), 'utf8')
  const url = SOURCES[name]
  if (!url) throw new Error(`SHEET_${name.toUpperCase()}_CSV is missing in .env`)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not download the "${name}" tab (HTTP ${res.status})`)
  return res.text()
}

// Help status: not yet helped / helped before / already adopted (shown as a badge)
const HELP: Record<string, string> = { 'not yet helped': 'new', 'helped before': 'helped', 'already adopted': 'adopted' }
const yes = (v?: string) => (v || '').trim().toLowerCase() === 'yes'
const slug = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
const bi = (r: Record<string, string>, k: string) => ({ en: r[k + '_en'] || '', ar: r[k + '_ar'] || '' })

// Finds every YouTube link in the cell (youtu.be, watch?v=, /shorts/, /embed/, /live/).
function youtubeIds(text?: string): string[] {
  const re = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^\s]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/g
  return [...new Set([...(text || '').matchAll(re)].map((m) => m[1]))]
}

const GROUP_URL = 'https://chat.whatsapp.com/FiqXQTpObxHHVSxO60TqOf?s=cl&p=a&mlu=4&ilr=4'
const TEAM_URL = 'https://wa.me/601156242491'

// The chat bot's questions and answers (sheet tab "FAQ", or the built-in copy in data/faq-default.csv).
// A problem here never stops the build: the bot just uses the built-in FAQ.
async function buildBot(setting: Record<string, string>) {
  let text = ''
  const url = process.env.SHEET_FAQ_CSV
  if (url) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      text = await res.text()
    } catch (e) {
      console.warn(`  ! Could not read the FAQ tab (${(e as Error).message}). Using the built-in FAQ instead.`)
    }
  }
  if (!text) text = fs.readFileSync(path.join(root, 'data/faq-default.csv'), 'utf8')
  const faq = rowsToFaq(parseCsv(text))
  const http = (v?: string, d = '') => (/^https?:\/\//.test((v || '').trim()) ? v!.trim() : d)
  const settings = { logUrl: http(setting.bot_log_url), contactUrl: http(setting.bot_contact_url, TEAM_URL), groupUrl: http(setting.bot_group_url, GROUP_URL) }
  fs.mkdirSync(path.join(root, 'docs/public'), { recursive: true })
  fs.writeFileSync(path.join(root, 'docs/public/bot-faq.json'), JSON.stringify({ settings, faq }))
  console.log(`Chat bot ready: ${faq.length} questions${settings.logUrl ? ', logging on' : ', logging off'}.`)
}

async function build() {
  if (useSample && (process.env.CF_PAGES || process.env.NETLIFY || process.env.CI)) {
    throw new Error('The four SHEET_..._CSV links are missing in the hosting settings (Cloudflare: Settings > Variables and Secrets). Without them the site would show the sample families.')
  }
  if (useSample) console.log('No sheet links in .env, so the SAMPLE data is being used.')
  const [fam, mem, lists, sets] = await Promise.all((['families', 'members', 'lists', 'settings'] as const).map((n) => getCsv(n).then(parseCsv)))

  console.log(`Read ${fam.length} rows from the Families tab and ${mem.length} from the Members tab.`)
  const settingMap = Object.fromEntries(sets.map((r) => [r.setting, r.value]))
  const settings = {
    showContact: yes(settingMap.show_contact_buttons),
    showPhotos: settingMap.show_photos === undefined ? true : yes(settingMap.show_photos),
    registerUrl: /^https?:\/\//.test((settingMap.register_url || '').trim()) ? settingMap.register_url.trim() : '', // the Tally registration form
  }

  try { await buildBot(settingMap) } catch (e) { console.warn('  ! Chat bot data skipped: ' + (e as Error).message) }

  const areas = lists.filter((r) => r.area_code).map((r) => ({ code: r.area_code, en: r.area_en, ar: r.area_ar }))
  const rels = lists.filter((r) => r.relation_code).map((r) => ({ code: r.relation_code, en: r.relation_en, ar: r.relation_ar }))
  const areaOf = (c: string) => areas.find((a) => a.code === c) || { code: c, en: c, ar: c }
  const relOf = (c: string) => rels.find((a) => a.code === c) || { code: c, en: c, ar: c }

  const families: any[] = []
  const seen = new Set<string>()
  const skipped: string[] = []

  for (const r of fam) {
    const id = slug(r.id || '')
    if (!id) continue
    if (r.status !== 'Published') continue // Draft / Hidden / empty: quietly left out
    const why: string[] = []
    if (!r.family_name_en && !r.family_name_ar) why.push('no family name')
    if (!r.area) why.push('no area')
    if (!r.story_en && !r.story_ar && !r.current_situation_en && !r.current_situation_ar && !youtubeIds(r.video_url).length) why.push('no story, situation or video')
    if (seen.has(id)) why.push('duplicate id')
    if (why.length) { skipped.push(`  - "${id}": ${why.join(', ')}`); continue }
    seen.add(id)

    let photo = null
    if (r.photo_url && yes(r.photo_consent) && settings.showPhotos) {
      const src = await downloadPhoto(id, r.photo_url)
      if (src) photo = { src, alt: bi(r, 'photo_alt') }
    }

    if (r.video_url && !youtubeIds(r.video_url).length) console.warn(`  ! "${id}": video_url is not a YouTube link, so no video is shown.`)

    const wa = cleanNumber(r.whatsapp_number)
    const ph = cleanNumber(r.phone_number)
    // When contact buttons are switched off, numbers are NOT copied into the website at all.
    const contact = settings.showContact && r.contact_mode === 'Direct' && (wa || ph)
      ? { whatsapp: wa ? '+' + wa : '', phone: ph ? '+' + ph : '' } : null

    families.push({
      id,
      featured: yes(r.featured),
      help: HELP[(r.support_status || '').trim().toLowerCase()] || '',
      name: bi(r, 'family_name'),
      area: areaOf(r.area),
      size: Number(r.family_size) || null,
      intro: bi(r, 'short_intro'),
      story: bi(r, 'story'),
      situation: bi(r, 'current_situation'),
      photo,
      videos: youtubeIds(r.video_url),
      members: mem.filter((m) => slug(m.family_id || '') === id && (m.first_name_en || m.first_name_ar)).map((m) => ({
        name: { en: m.first_name_en, ar: m.first_name_ar },
        relation: m.relation ? relOf(m.relation) : null,
        age: m.age ? Number(m.age) || null : null,
        about: { en: m.about_en, ar: m.about_ar },
      })),
      contact,
      support: /^https?:\/\//.test(r.support_link || '') ? { link: r.support_link, note: bi(r, 'support_note') } : null,
      verifiedOn: r.verified_on || '',
      updated: r.last_updated || '',
    })
  }

  // video thumbnail for each card (the first video of each family), 8 at a time
  const withVideo = families.filter((f) => f.videos.length)
  let next = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < withVideo.length) {
      const f = withVideo[next++]
      f.thumb = await downloadThumb(f.videos[0])
    }
  }))
  if (withVideo.length) console.log(`Video thumbnails: ${withVideo.filter((f) => f.thumb).length} of ${withVideo.length} saved.`)

  fs.mkdirSync(path.dirname(OUT), { recursive: true })
  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), settings, areas, families }, null, 1))
  console.log(`Website data ready: ${families.length} families published.`)
  if (skipped.length) console.warn(`Rows left out because something required is missing:\n${skipped.join('\n')}`)
}

const onHost = !!(process.env.CF_PAGES || process.env.NETLIFY || process.env.CI)

build().catch((e) => {
  // A saved copy is only a safety net on your own computer. On the host it could be old sample data, so fail loudly instead.
  if (fs.existsSync(OUT) && !onHost) {
    console.warn(`\n! Could not update from the spreadsheet: ${e.message}\n! Using the last saved copy of the data instead.\n`)
  } else {
    console.error(e)
    process.exit(1)
  }
})

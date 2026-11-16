// The bot's "brain": finds the FAQ entry that best fits a question. No AI and no server: plain word matching.
export type Lang = 'en' | 'ar'
export type FaqItem = {
  id: number | string
  popular: boolean
  q: { en: string; ar: string }
  kw: { en: string; ar: string }
  a: { en: string; ar: string }
  link: { url: string; label: { en: string; ar: string } } | null
}
export type Hit = { id: number | string; score: number }
export type Result = { lang: Lang; intent: 'greeting' | 'thanks' | 'bye' | null; hits: Hit[]; decision: 'answer' | 'suggest' | 'none' }

// how sure we must be (tuned on a test set of real questions)
export const ANSWER_AT = 0.6
export const SUGGEST_AT = 0.45
export const MARGIN = 0.05   // the best answer must beat the second best by this much, otherwise we ask

const EN_STOP = new Set('a an the is are was were be been being to of in on at for and or do does did i you we it its my me can could would will shall all time today now day what how why who whom when where which there this that these those with about from by as if am tell please like know get give also so very more some than then too up out into over under again here such own same other both each few most im ive thats whats hows any'.split(' '))
const AR_STOP = new Set('في من الي علي عن ما ماذا كيف لماذا هل هو هي هذا هذه ذلك تلك التي الذي ان او ثم لا لم لن كان يكون انا انت نحن هم لي لك لنا بعد قبل مع كل اي اذا قد لقد يا ممكن اريد ارجو هناك ايضا فقط حتي كما لكن بل'.split(' '))

export function normalize(s: string): string {
  return s.toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[’'`´]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectLang(text: string, fallback: Lang = 'en'): Lang {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length
  const la = (text.match(/[a-zA-Z]/g) || []).length
  if (!ar && !la) return fallback
  return ar > la ? 'ar' : 'en'
}

// words that mean the same thing for our purposes
const SYN_EN: Record<string, string> = {
  give: 'donat', giving: 'donat', gave: 'donat', contribut: 'donat', pledg: 'donat', gift: 'donat', donor: 'donat',
  send: 'transfer', sent: 'transfer', wire: 'transfer', remit: 'transfer', pay: 'transfer', payment: 'transfer',
  scam: 'fraud', cheat: 'fraud', fake: 'fraud', fraudulent: 'fraud', swindl: 'fraud', fraudst: 'fraud',
  administrator: 'admin', manager: 'admin', organiser: 'admin', organizer: 'admin',
  percentage: 'percent', cut: 'percent', commission: 'percent', ngo: 'charity', foundation: 'charity', nonprofit: 'charity',
  beneficiar: 'recipient', beneficiary: 'recipient', funds: 'money', fund: 'money', sponsor: 'adopt', foster: 'adopt', angkat: 'adopt',
  sign: 'join', register: 'join', enrol: 'join', enroll: 'join',
}

function stemEn(w: string): string {
  if (w.length <= 3 || /^\d+$/.test(w)) return w
  const rules: [RegExp, string][] = [[/ations?$/, 'at'], [/ions?$/, ''], [/ments?$/, ''], [/ings?$/, ''], [/ies$/, 'y'], [/ied$/, 'y'], [/ed$/, ''], [/es$/, ''], [/s$/, '']]
  for (const [re, to] of rules) {
    if (re.test(w)) { const s = w.replace(re, to); if (s.length >= 3) { w = s; break } }
  }
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1)
  return SYN_EN[w] ?? w
}

function stemAr(w: string): string {
  let s = w.replace(/^(وال|بال|كال|فال|لل|ال)/, '')
  if (s === w && s.length > 4 && s.startsWith('و')) s = s.slice(1)
  for (const suf of ['ات', 'ان', 'ون', 'ين', 'ها', 'هم', 'كم', 'نا', 'ه', 'ي']) {
    if (s.length - suf.length >= 3 && s.endsWith(suf)) { s = s.slice(0, -suf.length); break }
  }
  return s.length >= 2 ? s : w
}

export function tokens(text: string, lang: Lang): string[] {
  const stop = lang === 'ar' ? AR_STOP : EN_STOP
  const out: string[] = []
  for (const w of normalize(text).split(' ')) {
    if (!w || stop.has(w)) continue
    const s = lang === 'ar' ? stemAr(w) : stemEn(w)
    if (s.length >= 2 || /^\d$/.test(s)) out.push(s)
  }
  return out
}

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (cur[j] < rowMin) rowMin = cur[j]
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]
}

// how alike two words are: 1 = same, 0 = different (forgives small typos and word endings)
export function sim(a: string, b: string): number {
  if (a === b) return 1
  const m = Math.min(a.length, b.length)
  if (/[\u0600-\u06FF]/.test(a) && m >= 3 && Math.abs(a.length - b.length) <= 2 && (a.startsWith(b) || b.startsWith(a))) return 0.8
  if (m < 5) return 0
  let p = 0
  while (p < m && a[p] === b[p]) p++
  if (p >= 5 && p >= 0.7 * m) return 0.85
  if (lev(a, b, 1) <= 1) return 0.8
  if (m >= 8 && lev(a, b, 2) <= 2) return 0.65
  return 0
}

type Doc = { id: number | string; q: string[]; kw: Set<string>; a: Set<string>; phrases: string[][]; qSet: Set<string>; raw: string[] }
export type Index = { docs: Record<Lang, Doc[]>; idf: Record<Lang, Map<string, number>>; byId: Map<number | string, FaqItem> }

export function buildIndex(faq: FaqItem[]): Index {
  const docs = { en: [] as Doc[], ar: [] as Doc[] }
  const idf = { en: new Map<string, number>(), ar: new Map<string, number>() }
  for (const lang of ['en', 'ar'] as Lang[]) {
    const df = new Map<string, number>()
    for (const f of faq) {
      const q = tokens(f.q[lang], lang)
      const kwPhrases = f.kw[lang].split(/[;؛,،\n]/).map((p) => tokens(p, lang)).filter((p) => p.length)
      const kw = new Set(kwPhrases.flat())
      const a = new Set(tokens(f.a[lang], lang))
      const all = new Set([...q, ...kw, ...a])
      all.forEach((t) => df.set(t, (df.get(t) || 0) + 1))
      const raw = f.kw[lang].split(/[;؛,،\n]/).map((p) => normalize(p)).filter((p) => p.split(' ').length >= 2)
      raw.push(normalize(f.q[lang]))
      docs[lang].push({ id: f.id, q, qSet: new Set(q), kw, a, phrases: [q, ...kwPhrases], raw })
    }
    const N = faq.length || 1
    df.forEach((n, t) => idf[lang].set(t, Math.log(1 + N / (1 + n))))
  }
  return { docs, idf, byId: new Map(faq.map((f) => [f.id, f])) }
}

function best(t: string, set: Iterable<string>): number {
  let m = 0
  for (const x of set) { const s = sim(t, x); if (s > m) { m = s; if (m === 1) break } }
  return m
}

const GREET_WORDS = /^(hi+|hello|hey|heya|salam|salaam|assalamu ?alaikum|assalamualaikum|good (morning|afternoon|evening)|peace be upon you|السلام عليكم ورحمه الله وبركاته|السلام عليكم ورحمه الله|السلام عليكم|سلام عليكم|سلام|مرحبا|اهلا وسهلا|اهلا|هلا|صباح الخير|مساء الخير)( (there|team|everyone|all|brother|brothers|sister|admin|sir|madam|campaign|اخي|اخوي|اخواني|اختي))? ?/
const THANKS = /^(thanks?|thank you|thank u|thx|jazak ?allah.*|jazakallah.*|shukran|syukran|many thanks|شكرا.*|جزاك الله.*|بارك الله.*|مشكور.*)$/
const BYE = /^(bye|goodbye|see you|ma salama|wassalam|وعليكم السلام|مع السلامه|الى اللقاء)$/

export function search(index: Index, query: string, siteLang: Lang = 'en'): Result {
  const lang = detectLang(query, siteLang)
  const norm = normalize(query)
  const greeted = norm.replace(GREET_WORDS, '').trim()
  const intent = greeted === '' && GREET_WORDS.test(norm) ? 'greeting' : THANKS.test(norm) ? 'thanks' : BYE.test(norm) ? 'bye' : null
  if (intent) return { lang, intent, hits: [], decision: 'none' }
  const text = greeted || norm
  const qt = tokens(text, lang)
  if (!qt.length) return { lang, intent: null, hits: [], decision: 'none' }
  const idf = index.idf[lang]
  const weights = qt.map((t) => idf.get(t) ?? Math.log(1 + 69))   // unknown words count as important
  const wSum = weights.reduce((a, b) => a + b, 0)
  const scored: Hit[] = index.docs[lang].map((d) => {
    let cov = 0
    let qHit = 0
    let qOnly = 0
    let unknown = 0
    qt.forEach((t, i) => {
      const sq = best(t, d.qSet), sk = best(t, d.kw), sa = best(t, d.a)
      cov += weights[i] * Math.max(sq, sk * 0.9, sa * 0.4)
      qHit += Math.max(sq, sk * 0.9) >= 0.8 ? 1 : 0
      qOnly += sq >= 0.8 ? 1 : 0
      if (Math.max(sq, sk, sa) < 0.8) unknown += weights[i]
    })
    // how closely a whole keyword phrase / question matches the whole query (both directions)
    let dice = 0
    for (const p of d.phrases) {
      let m = 0
      for (const t of p) if (qt.some((x) => sim(x, t) >= 0.85)) m++
      dice = Math.max(dice, (2 * m) / (p.length + qt.length))
    }
    // a keyword phrase written out word for word inside the question (stop words included)
    let rawHit = 0
    const padded = ' ' + text + ' '
    for (const p of d.raw) {
      if (padded.includes(' ' + p + ' ')) rawHit = Math.max(rawHit, p.split(' ').length / Math.max(text.split(' ').length, p.split(' ').length))
    }
    const qCover = d.q.length ? Math.min(1, qHit / d.q.length) : 0
    let score = (0.5 * (cov / wSum) + 0.7 * Math.max(dice, rawHit * 0.95) + 0.1 * qCover) * (1 - 0.4 * (unknown / wSum))
    if (qt.length === 1 && qOnly === 0) score = Math.min(score, 0.4)   // a single word that is only a keyword is too weak to answer
    return { id: d.id, score }
  })
  scored.sort((x, y) => y.score - x.score)
  return { lang, intent: null, hits: scored.slice(0, 4), decision: decide(scored) }
}

// answer only when we are sure; when two answers are close, offer both instead of guessing
export function decide(hits: Hit[], answerAt = ANSWER_AT, suggestAt = SUGGEST_AT, margin = MARGIN): 'answer' | 'suggest' | 'none' {
  const top = hits[0], second = hits[1]
  if (!top) return 'none'
  const gap = second ? top.score - second.score : top.score
  if (top.score >= answerAt && gap >= margin) return 'answer'
  if (top.score >= suggestAt) return 'suggest'
  if (top.score >= 0.25 && gap >= 0.12) return 'suggest'   // weak, but clearly ahead of the rest
  return 'none'
}

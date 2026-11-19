<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { useLang } from '../i18n'
import { buildIndex, search, type FaqItem, type Index, type Lang } from '../bot/match'
import { blocks, blocksLength, plain, reveal, type Block } from '../bot/format'
import { S } from '../bot/strings'

type Opt = { id: number | string; q: string }
type View = { title: string; blocks: Block[]; tag: string; link: { url: string; label: string } | null }
type Typed = { shown: number; total: number; done: boolean }
type Msg =
  | { role: 'user'; text: string }
  | ({ role: 'bot'; kind: 'text'; text: string } & Typed)
  | ({ role: 'bot'; kind: 'intro'; text: string; popular: Opt[] } & Typed)
  | ({ role: 'bot'; kind: 'answer'; view: View; query: string; id: number | string; related: Opt[]; vote: '' | 'yes' | 'no' } & Typed)
  | ({ role: 'bot'; kind: 'options'; text: string; options: Opt[]; team: boolean; saved: boolean; query: string } & Typed)
type BotMsg = Exclude<Msg, { role: 'user' }>

const POPULAR_SHOWN = 3

const { L } = useLang()
const t = computed(() => S[L.value])

const open = ref(false)
const closing = ref(false)
const loading = ref(false)
const failed = ref(false)
const input = ref('')
const live = ref('')
const messages = ref<Msg[]>([])
const panel = ref<HTMLElement | null>(null)
const launcher = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)

let faq: FaqItem[] = []
let index: Index | null = null
let settings = { logUrl: '', contactUrl: 'https://wa.me/601156242491', groupUrl: '' }
const logged = new Set<string>()
let logCount = 0
let lastPopular: (number | string)[] = []
const timers = new Map<Typed, number[]>()

const question = (f: FaqItem, lang: Lang) => f.q[lang] || f.q[lang === 'en' ? 'ar' : 'en']
const opt = (id: number | string, lang: Lang): Opt => ({ id, q: question(index!.byId.get(id)!, lang) })

function viewOf(id: number | string, lang: Lang): View {
  const f = index!.byId.get(id)!
  const other: Lang = lang === 'en' ? 'ar' : 'en'
  const hasText = !!f.a[lang]
  const link = f.link ? { url: f.link.url, label: f.link.label[lang] || f.link.label[other] || t.value.askTeam } : null
  return { title: question(f, lang), blocks: blocks(f.a[lang] || f.a[other]), tag: hasText ? '' : other === 'en' ? t.value.inEnglish : t.value.inArabic, link }
}

async function load() {
  if (index || loading.value) return
  loading.value = true
  failed.value = false
  try {
    const res = await fetch(withBase('/bot-faq.json'), { cache: 'no-cache' })
    if (!res.ok) throw new Error(String(res.status))
    const data = await res.json()
    faq = data.faq || []
    settings = { ...settings, ...(data.settings || {}) }
    index = buildIndex(faq)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

function teamLink(q = ''): string {
  const url = settings.contactUrl
  if (!q || !url.includes('wa.me')) return url
  return url + (url.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent(t.value.prefill + q)
}

// Saves questions the bot could not answer to a private Google Sheet tab (only when bot_log_url is set).
function log(type: 'no-answer' | 'unsure' | 'not-helpful', q: string, lang: Lang, matched: number | string | '') {
  if (!settings.logUrl || logCount >= 6) return false
  const key = type + '|' + q.toLowerCase()
  if (logged.has(key)) return true
  logged.add(key)
  logCount++
  try {
    fetch(settings.logUrl, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ t: type, q: q.slice(0, 300), l: lang, m: matched, p: location.pathname }) }).catch(() => {})
    return true
  } catch {
    return false
  }
}

/* ---------- typing effect ---------- */
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const nearBottom = () => { const el = list.value; return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 90 }
const scrollDown = () => nextTick(() => { const el = list.value; if (el) el.scrollTop = el.scrollHeight })

function clearTimers(m: Typed) {
  ;(timers.get(m) || []).forEach((id) => { clearTimeout(id); clearInterval(id) })
  timers.delete(m)
}

function finish(m: BotMsg) {
  clearTimers(m)
  m.shown = m.total
  m.done = true
  live.value = m.kind === 'answer' ? `${m.view.title}. ${plain(m.view.blocks)}` : m.text
  scrollDown()
}

function finishAll() {
  messages.value.forEach((m) => { if (m.role === 'bot' && !m.done) finish(m) })
}

function startTyping(m: BotMsg, delay = 420) {
  if (reduced() || m.total === 0) { finish(m); return }
  const steps = Math.max(8, Math.round(Math.min(2800, Math.max(600, m.total * 14)) / 30))   // about 2.8s at most, however long the answer
  const per = Math.max(1, Math.ceil(m.total / steps))
  const wait = window.setTimeout(() => {
    const tick = window.setInterval(() => {
      const stick = nearBottom()
      m.shown = Math.min(m.total, m.shown + per)
      if (m.shown >= m.total) finish(m)
      else if (stick) scrollDown()
    }, 30)
    timers.set(m, [...(timers.get(m) || []), tick])
  }, delay)
  timers.set(m, [wait])
}

function push(m: Msg, delay?: number) {
  messages.value.push(m)
  const live = messages.value[messages.value.length - 1]   // the reactive copy
  if (live.role === 'bot') startTyping(live, delay)
}

const typed = (text: string): Typed => ({ shown: 0, total: text.length, done: false })

/* ---------- 3 popular questions, a new set every time the chat is opened ---------- */
function popularSet(): Opt[] {
  let pool = faq.filter((f) => f.popular)
  if (!pool.length) pool = faq.slice(0, 6)
  const fresh = pool.filter((f) => !lastPopular.includes(f.id))
  if (fresh.length >= POPULAR_SHOWN) pool = fresh
  const a = [...pool]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  const pick3 = a.slice(0, POPULAR_SHOWN)
  lastPopular = pick3.map((f) => f.id)
  return pick3.map((f) => opt(f.id, L.value))
}

async function openPanel() {
  open.value = true
  document.documentElement.classList.add('ask-open')
  await load()
  if (index && !messages.value.length) push({ role: 'bot', kind: 'intro', text: t.value.hello, popular: popularSet(), ...typed(t.value.hello) }, 250)
  await nextTick()
  panel.value?.focus()
}

// closing ends the chat: the window fades down, then the next time it is opened it starts fresh with new popular questions
function closePanel() {
  if (closing.value) return
  messages.value.forEach((m) => { if (m.role === 'bot') clearTimers(m) })
  document.documentElement.classList.remove('ask-open')
  const done = () => {
    messages.value = []
    input.value = ''
    live.value = ''
    open.value = false
    closing.value = false
    nextTick(() => launcher.value?.focus())
  }
  if (reduced()) { done(); return }
  closing.value = true
  window.setTimeout(done, 300)
}

function answer(id: number | string, query: string, lang: Lang, related: Opt[] = []) {
  const view = viewOf(id, lang)
  const total = blocksLength(view.blocks)
  push({ role: 'bot', kind: 'answer', view, query, id, related, vote: '', shown: 0, total, done: false })
}

function ask(raw: string) {
  const text = raw.trim().slice(0, 300)
  if (!text || !index) return
  finishAll()
  messages.value.push({ role: 'user', text })
  const r = search(index, text, L.value)
  const lang = r.lang
  if (r.intent) {
    const reply = r.intent === 'greeting' ? S[lang].greet : r.intent === 'thanks' ? S[lang].thanks : S[lang].bye
    push({ role: 'bot', kind: 'text', text: reply, ...typed(reply) })
    return
  }
  const near = r.hits.filter((h) => h.score >= 0.2).slice(0, 3)
  if (r.decision === 'answer') {
    answer(r.hits[0].id, text, lang, r.hits.slice(1, 3).filter((h) => h.score >= 0.4).map((h) => opt(h.id, lang)))
  } else if (r.decision === 'suggest') {
    log('unsure', text, lang, r.hits[0].id)
    push({ role: 'bot', kind: 'options', text: S[lang].suggest, options: near.map((h) => opt(h.id, lang)), team: false, saved: false, query: text, ...typed(S[lang].suggest) })
  } else {
    const saved = log('no-answer', text, lang, '')
    push({ role: 'bot', kind: 'options', text: S[lang].none, options: near.map((h) => opt(h.id, lang)), team: true, saved, query: text, ...typed(S[lang].none) })
  }
}

function submit() {
  const q = input.value
  input.value = ''
  ask(q)
}

function pick(id: number | string) {
  if (!index) return
  finishAll()
  const lang = L.value
  messages.value.push({ role: 'user', text: question(index.byId.get(id)!, lang) })
  answer(id, '', lang)
}

function vote(m: Extract<Msg, { kind: 'answer' }>, v: 'yes' | 'no') {
  m.vote = v
  if (v === 'no') log('not-helpful', m.query || m.view.title, L.value, m.id)
}

const shownBlocks = (m: Extract<Msg, { kind: 'answer' }>) => (m.done ? m.view.blocks : reveal(m.view.blocks, m.shown))

watch(() => messages.value.length, scrollDown)
onBeforeUnmount(() => {
  messages.value.forEach((m) => { if (m.role === 'bot') clearTimers(m) })
  document.documentElement.classList.remove('ask-open')
})
</script>

<template>
  <div class="ask-bot">
    <button v-if="!open" ref="launcher" class="ask-launch" type="button" aria-haspopup="dialog" @click="openPanel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5z" /></svg>
      <span>{{ t.button }}</span>
    </button>

    <div v-if="open" ref="panel" class="ask-panel" :class="{ 'is-closing': closing }" role="dialog" aria-modal="true" :aria-label="t.title" tabindex="-1" @keydown.esc="closePanel">
      <header class="ask-head">
        <h2>{{ t.title }}</h2>
        <button class="ask-close" type="button" @click="closePanel"><span aria-hidden="true">✕</span> {{ t.close }}</button>
      </header>

      <div ref="list" class="ask-msgs">
        <p v-if="loading" class="ask-note">{{ t.loading }}</p>
        <p v-if="failed" class="ask-note">{{ t.error }} <a :href="teamLink()" target="_blank" rel="noopener">{{ t.askTeam }}</a></p>

        <template v-for="(m, i) in messages" :key="i">
          <div v-if="m.role === 'user'" class="ask-msg user" dir="auto">{{ m.text }}</div>

          <div v-else-if="m.kind === 'text'" class="ask-msg bot" @click="!m.done && finish(m)">
            <p v-if="!m.done && m.shown === 0" class="ask-dots" aria-hidden="true"><span></span><span></span><span></span></p>
            <p v-else dir="auto">{{ m.text.slice(0, m.shown) }}</p>
          </div>

          <div v-else-if="m.kind === 'intro'" class="ask-msg bot" @click="!m.done && finish(m)">
            <p v-if="!m.done && m.shown === 0" class="ask-dots" aria-hidden="true"><span></span><span></span><span></span></p>
            <p v-else dir="auto">{{ m.text.slice(0, m.shown) }}</p>
            <div v-if="m.done" class="ask-extra">
              <p class="ask-sub">{{ t.popular }}</p>
              <button v-for="o in m.popular" :key="o.id" class="ask-chip" type="button" dir="auto" @click="pick(o.id)">{{ o.q }}</button>
            </div>
          </div>

          <div v-else-if="m.kind === 'answer'" class="ask-msg bot answer" @click="!m.done && finish(m)">
            <h3 dir="auto">{{ m.view.title }}</h3>
            <p v-if="!m.done && m.shown === 0" class="ask-dots" aria-hidden="true"><span></span><span></span><span></span></p>
            <p v-if="m.view.tag" class="ask-tag">{{ m.view.tag }}</p>
            <template v-for="(b, bi) in shownBlocks(m)" :key="bi">
              <p v-if="b.type === 'p'" dir="auto"><template v-for="(x, xi) in b.parts" :key="xi"><strong v-if="x.b">{{ x.t }}</strong><template v-else>{{ x.t }}</template></template></p>
              <ul v-else dir="auto"><li v-for="(it, ii) in b.items" :key="ii"><template v-for="(x, xi) in it" :key="xi"><strong v-if="x.b">{{ x.t }}</strong><template v-else>{{ x.t }}</template></template></li></ul>
            </template>
            <div v-if="m.done" class="ask-extra">
              <a v-if="m.view.link" class="ask-btn gold" :href="m.view.link.url" target="_blank" rel="noopener">{{ m.view.link.label }}</a>
              <div v-if="!m.vote" class="ask-vote">
                <span>{{ t.helpful }}</span>
                <button type="button" @click="vote(m, 'yes')">{{ t.yes }}</button>
                <button type="button" @click="vote(m, 'no')">{{ t.no }}</button>
              </div>
              <template v-else>
                <p class="ask-note">{{ m.vote === 'yes' ? t.thanksVote : t.sorryVote }}</p>
                <a v-if="m.vote === 'no'" class="ask-btn" :href="teamLink(m.query)" target="_blank" rel="noopener">{{ t.askTeam }}</a>
              </template>
              <template v-if="m.related.length">
                <p class="ask-sub">{{ t.related }}</p>
                <button v-for="o in m.related" :key="o.id" class="ask-chip" type="button" dir="auto" @click="pick(o.id)">{{ o.q }}</button>
              </template>
            </div>
          </div>

          <div v-else class="ask-msg bot" @click="!m.done && finish(m)">
            <p v-if="!m.done && m.shown === 0" class="ask-dots" aria-hidden="true"><span></span><span></span><span></span></p>
            <p v-else dir="auto">{{ m.text.slice(0, m.shown) }}</p>
            <div v-if="m.done" class="ask-extra">
              <template v-if="m.options.length">
                <p v-if="m.team" class="ask-sub">{{ t.closest }}</p>
                <button v-for="o in m.options" :key="o.id" class="ask-chip" type="button" dir="auto" @click="pick(o.id)">{{ o.q }}</button>
              </template>
              <template v-if="m.team">
                <a class="ask-btn gold" :href="teamLink(m.query)" target="_blank" rel="noopener">{{ t.askTeam }}</a>
                <p v-if="m.saved" class="ask-note">{{ t.saved }}</p>
              </template>
            </div>
          </div>
        </template>
      </div>

      <div class="ask-sr" aria-live="polite">{{ live }}</div>
      <form class="ask-form" @submit.prevent="submit">
        <label class="ask-sr" for="ask-q">{{ t.placeholder }}</label>
        <input id="ask-q" v-model="input" type="text" :placeholder="t.placeholder" maxlength="300" autocomplete="off" enterkeyhint="send" />
        <button type="submit" :disabled="loading || failed">{{ t.send }}</button>
      </form>
      <p class="ask-privacy">{{ t.privacy }}</p>
    </div>
  </div>
</template>

<style>
html.ask-open { overflow: hidden; }
.ask-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@keyframes ask-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
@keyframes ask-down { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(24px); } }
@keyframes ask-dot { 0%, 80%, 100% { transform: translateY(0); opacity: 0.35; } 40% { transform: translateY(-5px); opacity: 1; } }

.ask-launch { position: fixed; z-index: 60; inset-inline-end: 16px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); display: inline-flex; align-items: center; gap: 10px; min-height: 58px; padding: 0 22px; border: 0; border-radius: 999px; background: #17503a; color: #fff7e6; font: inherit; font-size: 1.05rem; font-weight: 700; cursor: pointer; box-shadow: 0 6px 20px rgba(15, 61, 44, 0.4); animation: ask-up 0.6s ease-out 0.5s backwards; }
.ask-launch svg { flex: none; width: 24px; height: 24px; color: #e8b84a; }
.ask-launch:hover { background: #0f3d2c; }

/* the chat: the same pale gold as the "Meet the Families" button */
.ask-panel { position: fixed; z-index: 70; inset: 0; display: flex; flex-direction: column; background: #f7e3b0; color: #1f1a14; font-size: 1.05rem; line-height: 1.6; animation: ask-up 0.4s ease-out; }
.ask-panel:focus { outline: none; }
.ask-panel.is-closing { animation: ask-down 0.3s ease-in forwards; pointer-events: none; }
.ask-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; background: #0f3d2c; border-bottom: 4px solid #b4432b; color: #fff7e6; }
.ask-head h2 { margin: 0; padding: 0; border: 0; font-size: 1.1rem; line-height: 1.3; color: #fff7e6; }
.ask-close { display: inline-flex; flex: none; align-items: center; gap: 8px; white-space: nowrap; min-height: 48px; padding: 0 16px; border: 2px solid #fff7e6; border-radius: 10px; background: transparent; color: #fff7e6; font: inherit; font-weight: 700; cursor: pointer; }
.ask-msgs { flex: 1; display: flex; flex-direction: column; gap: 14px; padding: 16px; overflow-y: auto; overscroll-behavior: contain; }
.ask-msg { max-width: 94%; padding: 12px 16px; border-radius: 16px; overflow-wrap: anywhere; animation: ask-up 0.4s ease-out; }
.ask-msg p, .ask-msg ul { margin: 0 0 10px; }
.ask-msg > :last-child { margin-bottom: 0; }
.ask-msg ul { padding-inline-start: 22px; }
.ask-msg h3 { margin: 0 0 8px; font-size: 1.1rem; line-height: 1.4; color: #17503a; }
.ask-msg.bot { align-self: flex-start; background: #fffaf0; border: 1px solid #dcc17c; border-end-start-radius: 4px; box-shadow: 0 2px 8px rgba(60, 40, 10, 0.1); }
.ask-msg.user { align-self: flex-end; background: #17503a; color: #fff7e6; font-weight: 700; border-end-end-radius: 4px; }
.ask-extra { animation: ask-up 0.4s ease-out; }
.ask-dots { display: flex; gap: 6px; padding: 6px 2px; }
.ask-dots span { width: 9px; height: 9px; border-radius: 50%; background: #17503a; animation: ask-dot 1.2s infinite; }
.ask-dots span:nth-child(2) { animation-delay: 0.15s; }
.ask-dots span:nth-child(3) { animation-delay: 0.3s; }
.ask-sub { margin: 14px 0 8px !important; font-size: 0.9rem; font-weight: 800; letter-spacing: 0.04em; color: #43392d; }
.ask-note { font-size: 0.95rem; color: #43392d; }
.ask-tag { display: inline-block; padding: 1px 12px; border: 1px solid #dcc17c; border-radius: 999px; font-size: 0.8rem; background: #f7e3b0; }
.ask-chip { display: block; width: 100%; min-height: 52px; margin: 0 0 8px; padding: 10px 16px; border: 2px solid #17503a; border-radius: 12px; background: #fffdf7; color: #17503a; font: inherit; font-weight: 700; text-align: start; cursor: pointer; }
.ask-chip:hover { background: #dcebd5; }
.ask-btn { display: flex; align-items: center; justify-content: center; min-height: 52px; margin: 12px 0 4px; padding: 10px 18px; border: 2px solid #17503a; border-radius: 12px; background: #fffdf7; color: #17503a !important; font-weight: 700; text-align: center; text-decoration: none !important; }
.ask-btn.gold { background: #f7e3b0; border-color: #17503a; }
.ask-vote { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-top: 12px; font-size: 0.95rem; }
.ask-vote span { margin-inline-end: 4px; }
.ask-vote button { min-height: 48px; min-width: 76px; padding: 0 18px; border: 2px solid #17503a; border-radius: 10px; background: #fffdf7; color: #17503a; font: inherit; font-weight: 700; cursor: pointer; }
.ask-form { display: flex; gap: 10px; padding: 12px 16px 6px; background: #efd58f; border-top: 1px solid #dcc17c; }
.ask-form input { flex: 1; min-width: 0; min-height: 52px; padding: 8px 14px; border: 2px solid #8a7f70; border-radius: 12px; background: #fffdf7; color: #1f1a14; font: inherit; }
.ask-form button { min-height: 52px; padding: 0 20px; border: 0; border-radius: 12px; background: #17503a; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
.ask-form button:disabled { opacity: 0.5; cursor: default; }
.ask-privacy { margin: 0; padding: 4px 16px calc(10px + env(safe-area-inset-bottom, 0px)); background: #efd58f; font-size: 0.8rem; line-height: 1.4; color: #3b3225; }

@media (min-width: 640px) {
  .ask-panel { inset: auto; inset-inline-end: 20px; bottom: 20px; width: 430px; height: min(700px, calc(100vh - 40px)); border-radius: 18px; overflow: hidden; box-shadow: 0 16px 48px rgba(15, 61, 44, 0.45); }
  html.ask-open { overflow: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .ask-launch, .ask-panel, .ask-msg, .ask-extra, .ask-dots span { animation: none !important; }
}
@media (prefers-reduced-motion: no-preference) { .ask-chip, .ask-launch { transition: background 0.2s; } }
</style>

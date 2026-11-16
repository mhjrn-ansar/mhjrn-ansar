<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { useLang } from '../i18n'
import { buildIndex, detectLang, search, type FaqItem, type Index, type Lang } from '../bot/match'
import { blocks, type Block } from '../bot/format'
import { S } from '../bot/strings'

type Opt = { id: number | string; q: string }
type View = { title: string; blocks: Block[]; tag: string; link: { url: string; label: string } | null }
type Msg =
  | { role: 'user'; text: string }
  | { role: 'bot'; kind: 'text'; text: string }
  | { role: 'bot'; kind: 'intro'; text: string; popular: Opt[] }
  | { role: 'bot'; kind: 'answer'; view: View; query: string; id: number | string; related: Opt[]; vote: '' | 'yes' | 'no' }
  | { role: 'bot'; kind: 'options'; text: string; options: Opt[]; team: boolean; saved: boolean; query: string }

const { L } = useLang()
const t = computed(() => S[L.value])

const open = ref(false)
const loading = ref(false)
const failed = ref(false)
const input = ref('')
const messages = ref<Msg[]>([])
const panel = ref<HTMLElement | null>(null)
const launcher = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)

let faq: FaqItem[] = []
let index: Index | null = null
let settings = { logUrl: '', contactUrl: 'https://wa.me/601156242491', groupUrl: '' }
const logged = new Set<string>()
let logCount = 0

const question = (f: FaqItem, lang: Lang) => f.q[lang] || f.q[lang === 'en' ? 'ar' : 'en']
const opt = (id: number | string, lang: Lang): Opt => ({ id, q: question(index!.byId.get(id)!, lang) })

function viewOf(id: number | string, lang: Lang): View {
  const f = index!.byId.get(id)!
  const other: Lang = lang === 'en' ? 'ar' : 'en'
  const hasText = !!f.a[lang]
  const text = f.a[lang] || f.a[other]
  const link = f.link ? { url: f.link.url, label: f.link.label[lang] || f.link.label[other] || t.value.askTeam } : null
  return { title: question(f, lang), blocks: blocks(text), tag: hasText ? '' : other === 'en' ? t.value.inEnglish : t.value.inArabic, link }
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

async function openPanel() {
  open.value = true
  document.documentElement.classList.add('ask-open')
  await load()
  if (index && !messages.value.length) {
    const popular = faq.filter((f) => f.popular).slice(0, 8)
    messages.value.push({ role: 'bot', kind: 'intro', text: t.value.hello, popular: (popular.length ? popular : faq.slice(0, 6)).map((f) => opt(f.id, L.value)) })
  }
  await nextTick()
  panel.value?.focus()
}

function closePanel() {
  open.value = false
  document.documentElement.classList.remove('ask-open')
  nextTick(() => launcher.value?.focus())
}

function answer(id: number | string, query: string, lang: Lang, related: Opt[] = []) {
  messages.value.push({ role: 'bot', kind: 'answer', view: viewOf(id, lang), query, id, related, vote: '' })
}

function ask(raw: string) {
  const text = raw.trim().slice(0, 300)
  if (!text || !index) return
  messages.value.push({ role: 'user', text })
  const r = search(index, text, L.value)
  const lang = r.lang
  if (r.intent) {
    messages.value.push({ role: 'bot', kind: 'text', text: r.intent === 'greeting' ? S[lang].greet : r.intent === 'thanks' ? S[lang].thanks : S[lang].bye })
    return
  }
  const near = r.hits.filter((h) => h.score >= 0.2).slice(0, 3)
  if (r.decision === 'answer') {
    answer(r.hits[0].id, text, lang, r.hits.slice(1, 3).filter((h) => h.score >= 0.4).map((h) => opt(h.id, lang)))
  } else if (r.decision === 'suggest') {
    const saved = log('unsure', text, lang, r.hits[0].id)
    messages.value.push({ role: 'bot', kind: 'options', text: S[lang].suggest, options: near.map((h) => opt(h.id, lang)), team: false, saved: false, query: text })
    void saved
  } else {
    const saved = log('no-answer', text, lang, '')
    messages.value.push({ role: 'bot', kind: 'options', text: S[lang].none, options: near.map((h) => opt(h.id, lang)), team: true, saved, query: text })
  }
}

function submit() {
  const q = input.value
  input.value = ''
  ask(q)
}

function pick(id: number | string) {
  if (!index) return
  const lang = L.value
  messages.value.push({ role: 'user', text: question(index.byId.get(id)!, lang) })
  answer(id, '', lang)
}

function vote(m: Extract<Msg, { kind: 'answer' }>, v: 'yes' | 'no') {
  m.vote = v
  if (v === 'no') log('not-helpful', m.query || m.view.title, L.value, m.id)
}

watch(() => messages.value.length, async () => {
  await nextTick()
  const el = list.value
  if (el) el.scrollTop = el.scrollHeight
})
onBeforeUnmount(() => document.documentElement.classList.remove('ask-open'))
</script>

<template>
  <div class="ask-bot">
    <button v-if="!open" ref="launcher" class="ask-launch" type="button" aria-haspopup="dialog" @click="openPanel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5z" /></svg>
      <span>{{ t.button }}</span>
    </button>

    <div v-if="open" ref="panel" class="ask-panel" role="dialog" aria-modal="true" :aria-label="t.title" tabindex="-1" @keydown.esc="closePanel">
      <header class="ask-head">
        <h2>{{ t.title }}</h2>
        <button class="ask-close" type="button" @click="closePanel"><span aria-hidden="true">✕</span> {{ t.close }}</button>
      </header>

      <div ref="list" class="ask-msgs" aria-live="polite">
        <p v-if="loading" class="ask-note">{{ t.loading }}</p>
        <p v-if="failed" class="ask-note">{{ t.error }} <a :href="teamLink()" target="_blank" rel="noopener">{{ t.askTeam }}</a></p>

        <template v-for="(m, i) in messages" :key="i">
          <div v-if="m.role === 'user'" class="ask-msg user" dir="auto">{{ m.text }}</div>

          <div v-else-if="m.kind === 'text'" class="ask-msg bot"><p dir="auto">{{ m.text }}</p></div>

          <div v-else-if="m.kind === 'intro'" class="ask-msg bot">
            <p dir="auto">{{ m.text }}</p>
            <p class="ask-sub">{{ t.popular }}</p>
            <button v-for="o in m.popular" :key="o.id" class="ask-chip" type="button" dir="auto" @click="pick(o.id)">{{ o.q }}</button>
          </div>

          <div v-else-if="m.kind === 'answer'" class="ask-msg bot answer">
            <h3 dir="auto">{{ m.view.title }}</h3>
            <p v-if="m.view.tag" class="ask-tag">{{ m.view.tag }}</p>
            <template v-for="(b, bi) in m.view.blocks" :key="bi">
              <p v-if="b.type === 'p'" dir="auto"><template v-for="(x, xi) in b.parts" :key="xi"><strong v-if="x.b">{{ x.t }}</strong><template v-else>{{ x.t }}</template></template></p>
              <ul v-else dir="auto"><li v-for="(it, ii) in b.items" :key="ii"><template v-for="(x, xi) in it" :key="xi"><strong v-if="x.b">{{ x.t }}</strong><template v-else>{{ x.t }}</template></template></li></ul>
            </template>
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

          <div v-else class="ask-msg bot">
            <p dir="auto">{{ m.text }}</p>
            <template v-if="m.options.length">
              <p v-if="m.team" class="ask-sub">{{ t.closest }}</p>
              <button v-for="o in m.options" :key="o.id" class="ask-chip" type="button" dir="auto" @click="pick(o.id)">{{ o.q }}</button>
            </template>
            <template v-if="m.team">
              <a class="ask-btn gold" :href="teamLink(m.query)" target="_blank" rel="noopener">{{ t.askTeam }}</a>
              <p v-if="m.saved" class="ask-note">{{ t.saved }}</p>
            </template>
          </div>
        </template>
      </div>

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

.ask-launch { position: fixed; z-index: 60; inset-inline-end: 16px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); display: inline-flex; align-items: center; gap: 10px; min-height: 58px; padding: 0 22px; border: 0; border-radius: 999px; background: #17503a; color: #fff7e6; font: inherit; font-size: 1.05rem; font-weight: 700; cursor: pointer; box-shadow: 0 6px 20px rgba(15, 61, 44, 0.4); }
.ask-launch svg { flex: none; width: 24px; height: 24px; color: #e8b84a; }
.ask-launch:hover { background: #0f3d2c; }

.ask-panel { position: fixed; z-index: 70; inset: 0; display: flex; flex-direction: column; background: #f7f0e0; color: #1f1a14; font-size: 1.05rem; line-height: 1.6; }
.ask-panel:focus { outline: none; }
.ask-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; background: #0f3d2c; border-bottom: 4px solid #b4432b; color: #fff7e6; }
.ask-head h2 { margin: 0; padding: 0; border: 0; font-size: 1.1rem; line-height: 1.3; color: #fff7e6; }
.ask-close { display: inline-flex; flex: none; align-items: center; gap: 8px; white-space: nowrap; min-height: 48px; padding: 0 16px; border: 2px solid #fff7e6; border-radius: 10px; background: transparent; color: #fff7e6; font: inherit; font-weight: 700; cursor: pointer; }
.ask-msgs { flex: 1; display: flex; flex-direction: column; gap: 14px; padding: 16px; overflow-y: auto; overscroll-behavior: contain; }
.ask-msg { max-width: 94%; padding: 12px 16px; border-radius: 16px; overflow-wrap: anywhere; }
.ask-msg p, .ask-msg ul { margin: 0 0 10px; }
.ask-msg > :last-child { margin-bottom: 0; }
.ask-msg ul { padding-inline-start: 22px; }
.ask-msg h3 { margin: 0 0 8px; font-size: 1.1rem; line-height: 1.4; color: #17503a; }
.ask-msg.bot { align-self: flex-start; background: #fffaf0; border: 1px solid #d8c8a8; border-end-start-radius: 4px; }
.ask-msg.user { align-self: flex-end; background: #f7e3b0; color: #17503a; font-weight: 700; border-end-end-radius: 4px; }
.ask-sub { margin: 14px 0 8px !important; font-size: 0.9rem; font-weight: 800; letter-spacing: 0.04em; color: #43392d; }
.ask-note { font-size: 0.95rem; color: #43392d; }
.ask-tag { display: inline-block; padding: 1px 12px; border: 1px solid #d8c8a8; border-radius: 999px; font-size: 0.8rem; background: #f3ece0; }
.ask-chip { display: block; width: 100%; min-height: 52px; margin: 0 0 8px; padding: 10px 16px; border: 2px solid #17503a; border-radius: 12px; background: #fffdf7; color: #17503a; font: inherit; font-weight: 700; text-align: start; cursor: pointer; }
.ask-chip:hover { background: #dcebd5; }
.ask-btn { display: flex; align-items: center; justify-content: center; min-height: 52px; margin: 12px 0 4px; padding: 10px 18px; border: 2px solid #17503a; border-radius: 12px; background: #fffdf7; color: #17503a !important; font-weight: 700; text-align: center; text-decoration: none !important; }
.ask-btn.gold { background: #f7e3b0; border-color: #f7e3b0; }
.ask-vote { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-top: 12px; font-size: 0.95rem; }
.ask-vote span { margin-inline-end: 4px; }
.ask-vote button { min-height: 48px; min-width: 76px; padding: 0 18px; border: 2px solid #17503a; border-radius: 10px; background: #fffdf7; color: #17503a; font: inherit; font-weight: 700; cursor: pointer; }
.ask-form { display: flex; gap: 10px; padding: 12px 16px 6px; background: #efe5cf; border-top: 1px solid #d8c8a8; }
.ask-form input { flex: 1; min-width: 0; min-height: 52px; padding: 8px 14px; border: 2px solid #8a7f70; border-radius: 12px; background: #fffdf7; color: #1f1a14; font: inherit; }
.ask-form button { min-height: 52px; padding: 0 20px; border: 0; border-radius: 12px; background: #17503a; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
.ask-form button:disabled { opacity: 0.5; cursor: default; }
.ask-privacy { margin: 0; padding: 4px 16px calc(10px + env(safe-area-inset-bottom, 0px)); background: #efe5cf; font-size: 0.8rem; line-height: 1.4; color: #43392d; }

@media (min-width: 640px) {
  .ask-panel { inset: auto; inset-inline-end: 20px; bottom: 20px; width: 430px; height: min(700px, calc(100vh - 40px)); border-radius: 18px; overflow: hidden; box-shadow: 0 16px 48px rgba(15, 61, 44, 0.45); }
  html.ask-open { overflow: auto; }
}
@media (prefers-reduced-motion: no-preference) { .ask-chip, .ask-launch { transition: background 0.2s; } }
</style>

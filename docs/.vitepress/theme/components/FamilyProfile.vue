<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { useLang, pick, paragraphs, ui } from '../i18n'

const props = defineProps<{ family: any }>()
const { L, prefix } = useLang()
const t = computed(() => ui[L.value])
const f = computed(() => props.family)
const name = computed(() => pick(f.value.name, L.value)?.text ?? f.value.id)
const alt = computed(() => pick(f.value.photo?.alt, L.value)?.text ?? name.value)
const area = computed(() => f.value.area[L.value] || f.value.area.en)
const intro = computed(() => pick(f.value.intro, L.value))
const situation = computed(() => pick(f.value.situation, L.value))
const story = computed(() => pick(f.value.story, L.value))
const videos = computed<string[]>(() => f.value.videos || [])
const tag = (from: string) => (from === 'en' ? t.value.tagEn : t.value.tagAr)

const members = computed(() => (f.value.members || []).map((m: any) => ({
  name: pick(m.name, L.value)?.text ?? '',
  relation: m.relation ? m.relation[L.value] || m.relation.en : '',
  age: m.age, about: pick(m.about, L.value),
})))

// "At a glance": only facts that have data are shown.
const facts = computed(() => {
  const x = t.value
  const list: { key: string; label: string; value: string; href?: string }[] = [
    { key: 'area', label: x.factLocation, value: area.value },
  ]
  if (f.value.size) list.push({ key: 'size', label: x.factSize, value: x.people(f.value.size) })
  if (videos.value.length) list.push({ key: 'videos', label: x.factVideos, value: x.videoCount(videos.value.length), href: '#videos' })
  if (f.value.contact) list.push({ key: 'contact', label: x.factContact, value: x.available, href: '#help' })
  if (f.value.support) list.push({ key: 'support', label: x.factSupport, value: x.supportYes, href: '#help' })
  if (f.value.verifiedOn) list.push({ key: 'verified', label: x.factVerified, value: f.value.verifiedOn })
  if (f.value.updated) list.push({ key: 'updated', label: x.factUpdated, value: f.value.updated })
  return list
})
const hasHelp = computed(() => !!(f.value.contact || f.value.support))

// Videos load only after a tap (keeps the page light and private).
const playing = ref<Record<string, boolean>>({})
</script>

<template>
  <article class="profile">
    <header class="p-head" :class="{ 'has-photo': f.photo }">
      <div class="p-head-text">
        <a class="back-link" :href="withBase(prefix + '/families/')">{{ t.back }}</a>
        <p class="eyebrow">{{ t.profileLabel }}</p>
        <h1>{{ name }}</h1>
        <ul class="chips">
          <li>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
            <span>{{ area }}</span>
          </li>
          <li v-if="f.size">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" /><circle cx="10" cy="8" r="3.5" /><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.7a3.5 3.5 0 0 1 0 6.6" /></svg>
            <span>{{ t.people(f.size) }}</span>
          </li>
        </ul>
        <template v-if="intro">
          <p v-if="intro.fallback" class="tag">{{ tag(intro.from) }}</p>
          <p class="lead">{{ intro.text }}</p>
        </template>
      </div>
      <figure v-if="f.photo" class="p-photo"><img :src="withBase(f.photo.src)" :alt="alt" /></figure>
    </header>

    <div class="p-body">
      <div class="p-main">
        <section v-if="situation" class="situation" aria-labelledby="situation-title">
          <h2 id="situation-title">{{ t.now }}</h2>
          <p v-if="situation.fallback" class="tag">{{ tag(situation.from) }}</p>
          <p v-for="p in paragraphs(situation.text)" :key="p">{{ p }}</p>
        </section>

        <section v-if="story || videos.length" class="story" aria-labelledby="story-title">
          <h2 id="story-title">{{ t.story }}</h2>
          <template v-if="story">
            <p v-if="story.fallback" class="tag">{{ tag(story.from) }}</p>
            <p v-for="p in paragraphs(story.text)" :key="p" class="body-text">{{ p }}</p>
          </template>
          <div v-if="videos.length" id="videos" class="videos">
            <p v-if="!story" class="muted">{{ t.videosNote }}</p>
            <figure v-for="(v, i) in videos" :key="v" class="video">
              <div class="video-frame">
                <iframe v-if="playing[v]" :src="`https://www.youtube-nocookie.com/embed/${v}?autoplay=1&rel=0`" :title="`${t.video} ${i + 1}: ${name}`" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
                <button v-else type="button" class="play" :aria-label="`${t.playVideo}: ${t.videoOf(i + 1, videos.length)}`" @click="playing[v] = true">
                  <span class="play-icon" aria-hidden="true"></span>
                  <span class="play-text">{{ t.playVideo }}</span>
                </button>
              </div>
              <figcaption>
                <span>{{ t.videoOf(i + 1, videos.length) }}</span>
                <a :href="`https://www.youtube.com/watch?v=${v}`" target="_blank" rel="noopener">{{ t.watchOn }}</a>
              </figcaption>
            </figure>
          </div>
        </section>
      </div>

      <div class="p-aside">
        <section class="facts-sec" aria-labelledby="facts-title">
          <h2 id="facts-title">{{ t.details }}</h2>
          <dl class="facts">
            <div v-for="x in facts" :key="x.key" class="fact">
              <dt>{{ x.label }}</dt>
              <dd><a v-if="x.href" :href="x.href">{{ x.value }}</a><template v-else>{{ x.value }}</template></dd>
            </div>
          </dl>
        </section>

        <section v-if="members.length" class="members-sec" aria-labelledby="members-title">
          <h2 id="members-title">{{ t.meet }}</h2>
          <ul class="members">
            <li v-for="(m, i) in members" :key="i">
              <span class="avatar" :class="'c' + (i % 4)" aria-hidden="true">{{ m.name.charAt(0) }}</span>
              <div class="m-info">
                <strong>{{ m.name }}</strong>
                <span v-if="m.relation" class="pill">{{ m.relation }}</span>
                <span v-if="m.age" class="age">{{ t.years(m.age) }}</span>
                <p v-if="m.about" class="m-about">{{ m.about.text }}</p>
              </div>
            </li>
          </ul>
        </section>

        <section v-if="hasHelp" id="help" class="help" aria-labelledby="help-title">
          <h2 id="help-title">{{ t.help }}</h2>
          <SayHelloBox v-if="f.contact" :family="f" />
          <GentleSupportBox v-if="f.support" :support="f.support" :name="name" />
        </section>
      </div>
    </div>
  </article>
</template>

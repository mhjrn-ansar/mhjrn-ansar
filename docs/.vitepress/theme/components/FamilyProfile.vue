<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { useLang, pick, paragraphs, ui } from '../i18n'

const props = defineProps<{ family: any }>()
const { L, prefix } = useLang()
const t = computed(() => ui[L.value])
const f = computed(() => props.family)
const name = computed(() => pick(f.value.name, L.value)?.text ?? f.value.id)
const alt = computed(() => pick(f.value.photo?.alt, L.value)?.text ?? name.value)
const tag = (from: string) => (from === 'en' ? t.value.tagEn : t.value.tagAr)

// Sections appear only when they have content, in this order.
const sections = computed(() =>
  ([['story', 'story'], ['situation', 'now']] as const)
    .map(([key, title]) => ({ key, title: t.value[title], v: pick(f.value[key], L.value) }))
    .filter((s) => s.v),
)
const members = computed(() => f.value.members.map((m: any) => ({
  name: pick(m.name, L.value)?.text ?? '',
  relation: m.relation ? m.relation[L.value] || m.relation.en : '',
  age: m.age, about: pick(m.about, L.value),
})))
</script>

<template>
  <article class="page-box profile">
    <p><a :href="withBase(prefix + '/families/')">← {{ t.back }}</a></p>
    <img v-if="f.photo" class="profile-photo" :src="withBase(f.photo.src)" :alt="alt" />
    <h1>{{ name }}</h1>
    <p class="meta">{{ f.area[L] || f.area.en }}<template v-if="f.size"> · {{ t.people(f.size) }}</template></p>

    <section v-if="members.length">
      <h2>{{ t.meet }}</h2>
      <ul class="member-grid">
        <li v-for="(m, i) in members" :key="i" class="member" :style="{ '--i': i }">
          <span class="avatar" :class="'c' + (i % 4)" aria-hidden="true">{{ m.name.charAt(0) }}</span>
          <div class="member-info">
            <strong class="member-name">{{ m.name }}</strong>
            <div class="member-tags">
              <span v-if="m.relation" class="pill">{{ m.relation }}</span>
              <span v-if="m.age" class="age">{{ t.years(m.age) }}</span>
            </div>
            <p v-if="m.about" class="about">{{ m.about.text }}</p>
          </div>
        </li>
      </ul>
    </section>

    <section v-for="s in sections" :key="s.key">
      <h2>{{ s.title }}</h2>
      <p v-if="s.v!.fallback" class="tag">{{ tag(s.v!.from) }}</p>
      <p v-for="p in paragraphs(s.v!.text)" :key="p">{{ p }}</p>
    </section>

    <section v-if="f.videos && f.videos.length" aria-labelledby="video-title">
      <h2 id="video-title">{{ t.video }}</h2>
      <div v-for="v in f.videos" :key="v" class="video-item">
        <div class="video-wrap">
          <iframe :src="`https://www.youtube-nocookie.com/embed/${v}`" :title="`${t.video}: ${name}`" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
        </div>
        <p><a :href="`https://www.youtube.com/watch?v=${v}`" target="_blank" rel="noopener">{{ t.watchOn }}</a></p>
      </div>
    </section>

    <SayHelloBox v-if="f.contact" :family="f" />
    <GentleSupportBox v-if="f.support" :support="f.support" :name="name" />
  </article>
</template>

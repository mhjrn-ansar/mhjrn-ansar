<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { useLang, pick, ui, STATUS } from '../i18n'

const props = defineProps<{ family: any }>()
const { L, prefix } = useLang()
const t = computed(() => ui[L.value])
const name = computed(() => pick(props.family.name, L.value)?.text ?? props.family.id)
const area = computed(() => props.family.area[L.value] || props.family.area.en)
const status = computed(() => STATUS[props.family.help])
const intro = computed(() => pick(props.family.intro, L.value)?.text)
const alt = computed(() => pick(props.family.photo?.alt, L.value)?.text ?? name.value)
</script>

<template>
  <article class="card" :class="{ 'has-photo': family.photo, 'has-thumb': !family.photo && family.thumb }">
    <img v-if="family.photo" class="card-photo" :src="withBase(family.photo.src)" :alt="alt" loading="lazy" />
    <template v-else-if="family.thumb">
      <img class="card-thumb" :src="withBase(family.thumb)" alt="" loading="lazy" />
      <span class="card-play" aria-hidden="true"></span>
    </template>
    <p v-if="status" class="status" :class="'s-' + family.help"><span aria-hidden="true">{{ status.icon }}</span> {{ t[status.key] }}</p>
    <h3><a :href="withBase(`${prefix}/families/${family.id}`)">{{ name }}</a></h3>
    <p class="meta">{{ area }}<template v-if="family.size"> · {{ t.people(family.size) }}</template></p>
    <p v-if="intro" class="card-intro">{{ intro }}</p>
    <p class="card-more" aria-hidden="true">{{ t.readStory }}</p>
  </article>
</template>

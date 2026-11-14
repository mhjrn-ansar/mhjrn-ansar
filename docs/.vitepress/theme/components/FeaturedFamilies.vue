<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { useLang, ui } from '../i18n'

const props = defineProps<{ cards: any[]; count?: number }>()
const { L, prefix } = useLang()
const n = computed(() => props.count ?? 2)
// If some families are marked "featured" in the sheet, pick among those; otherwise pick among everyone.
const pool = computed(() => {
  const f = props.cards.filter((c) => c.featured)
  return f.length ? f : props.cards
})

function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// The server page and the first paint show the same two (no mismatch); then a fresh random pair on every visit.
const shown = ref(pool.value.slice(0, n.value))
onMounted(() => { shown.value = shuffle(pool.value).slice(0, n.value) })
</script>

<template>
  <section v-if="shown.length" class="page-box wide">
    <h2>{{ ui[L].featured }}</h2>
    <div class="grid"><FamilyCard v-for="(c, i) in shown" :key="c.id" :family="c" :style="{ '--i': i }" /></div>
    <p><a class="big-button" :href="withBase(prefix + '/families/')">{{ ui[L].allFamilies }}</a></p>
  </section>
</template>

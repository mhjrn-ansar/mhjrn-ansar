<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { useLang, ui } from '../i18n'

const props = defineProps<{ cards: any[] }>()
const { L, prefix } = useLang()
const shown = computed(() => {
  const f = props.cards.filter((c) => c.featured)
  return (f.length ? f : props.cards).slice(0, 4)
})
</script>

<template>
  <section v-if="shown.length" class="page-box wide">
    <h2>{{ ui[L].featured }}</h2>
    <div class="grid"><FamilyCard v-for="(c, i) in shown" :key="c.id" :family="c" :style="{ '--i': i }" /></div>
    <p><a class="big-button" :href="withBase(prefix + '/families/')">{{ ui[L].allFamilies }}</a></p>
  </section>
</template>

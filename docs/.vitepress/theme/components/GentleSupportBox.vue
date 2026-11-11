<script setup lang="ts">
import { computed } from 'vue'
import { useLang, pick, paragraphs, ui } from '../i18n'

const props = defineProps<{ support: any; name: string }>()
const { L } = useLang()
const t = computed(() => ui[L.value])
const note = computed(() => pick(props.support.note, L.value))
</script>

<template>
  <section class="box support" aria-labelledby="support-title">
    <h2 id="support-title">{{ t.support(name) }}</h2>
    <template v-if="note"><p v-for="p in paragraphs(note.text)" :key="p">{{ p }}</p></template>
    <p><a class="big-button secondary" :href="support.link" target="_blank" rel="noopener noreferrer">{{ t.openLink }}</a></p>
  </section>
</template>

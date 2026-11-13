<script setup lang="ts">
import { computed } from 'vue'
import { useLang, pick, paragraphs, ui } from '../i18n'

const props = defineProps<{ support: any; name: string }>()
const { L } = useLang()
const t = computed(() => ui[L.value])
const note = computed(() => pick(props.support.note, L.value))
</script>

<template>
  <div class="help-block support">
    <h3>{{ t.support(name) }}</h3>
    <template v-if="note"><p v-for="p in paragraphs(note.text)" :key="p" class="help-lead">{{ p }}</p></template>
    <div class="help-actions">
      <a class="big-button" :href="support.link" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
        <span>{{ t.openLink }}</span>
      </a>
    </div>
  </div>
</template>

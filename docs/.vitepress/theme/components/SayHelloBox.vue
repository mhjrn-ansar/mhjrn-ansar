<script setup lang="ts">
import { computed } from 'vue'
import { useLang, pick, ui } from '../i18n'
import { whatsappLink, telLink, displayNumber } from '../../../../scripts/contact.ts'

const props = defineProps<{ family: any }>()
const { L } = useLang()
const t = computed(() => ui[L.value])
const name = computed(() => pick(props.family.name, L.value)?.text ?? '')
const wa = computed(() => (props.family.contact.whatsapp ? whatsappLink(props.family.contact.whatsapp, L.value, name.value) : null))
const tel = computed(() => telLink(props.family.contact.phone || props.family.contact.whatsapp))
const shownNumber = computed(() => displayNumber(props.family.contact.phone || props.family.contact.whatsapp))
</script>

<template>
  <div class="help-block say-hello">
    <h3>{{ t.hello }}</h3>
    <p class="help-lead">{{ t.helloLead }}</p>
    <div class="help-actions">
      <a v-if="wa" class="big-button" :href="wa" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5z" /></svg>
        <span>{{ t.wa }}</span>
      </a>
      <a v-if="tel" class="big-button secondary" :href="tel">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
        <span>{{ t.call }}</span>
      </a>
    </div>
    <p v-if="shownNumber" class="help-number">{{ t.number }}<bdi dir="ltr" class="number">{{ shownNumber }}</bdi></p>
    <p class="safety">{{ t.safety }}</p>
  </div>
</template>

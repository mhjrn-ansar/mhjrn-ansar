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
      <a v-if="wa" class="big-button" :href="wa" target="_blank" rel="noopener">{{ t.wa }}</a>
      <a v-if="tel" class="big-button secondary" :href="tel">{{ t.call }}</a>
    </div>
    <p v-if="shownNumber" class="help-number">{{ t.number }}: <bdi dir="ltr" class="number">{{ shownNumber }}</bdi></p>
    <p class="safety">{{ t.safety }}</p>
  </div>
</template>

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
  <section class="box say-hello" aria-labelledby="hello-title">
    <h2 id="hello-title">{{ t.hello }}</h2>
    <p>
      <a v-if="wa" class="big-button" :href="wa" target="_blank" rel="noopener">{{ t.wa }}</a>
      <a v-if="tel" class="big-button secondary" :href="tel">{{ t.call }}</a>
    </p>
    <p v-if="shownNumber">{{ t.number }}: <bdi dir="ltr" class="number">{{ shownNumber }}</bdi></p>
    <p class="safety">{{ t.safety }}</p>
  </section>
</template>

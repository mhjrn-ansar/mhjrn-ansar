<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../i18n'

defineProps<{ url?: string }>()
const { L } = useLang()
const T = {
  en: { start: 'Start registration', soon: 'The registration form is not open yet. Please ask the team on WhatsApp.' },
  ar: { start: 'ابدأ التسجيل', soon: 'نموذج التسجيل لم يُفتح بعد. يرجى سؤال الفريق عبر واتساب.' },
}
const t = computed(() => T[L.value])
</script>

<template>
  <p v-if="url"><a class="big-button" :href="url" target="_blank" rel="noopener">{{ t.start }}</a></p>
  <p v-else class="reg-soon">{{ t.soon }}</p>
</template>

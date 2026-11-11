<script setup lang="ts">
import { useLang, ui } from '../i18n'
defineProps<{ url?: string }>()
const { L } = useLang()
</script>

<template>
  <div v-if="url">
    <iframe class="form-frame" :src="url" :title="L === 'ar' ? 'نموذج مشاركة عائلة' : 'Share a family form'" loading="lazy"></iframe>
    <p><a class="big-button secondary" :href="url" target="_blank" rel="noopener">{{ ui[L].formOpen }}</a></p>
  </div>
  <p v-else class="box">{{ ui[L].noForm }}</p>
</template>

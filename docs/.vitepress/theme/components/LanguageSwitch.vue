<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { useLang, ui } from '../i18n'

const { site } = useData()
const route = useRoute()
const { L } = useLang()

// Same page, other language: /families/x <-> /ar/families/x
const href = computed(() => {
  let p = route.path
  const base = site.value.base
  if (base !== '/' && p.startsWith(base)) p = '/' + p.slice(base.length)
  const other = L.value === 'ar' ? p.replace(/^\/ar(?=\/|$)/, '') || '/' : '/ar' + p
  return withBase(other)
})
</script>

<template>
  <a class="lang-switch" :href="href" :lang="L === 'ar' ? 'en' : 'ar'">{{ ui[L].switchTo }}</a>
</template>

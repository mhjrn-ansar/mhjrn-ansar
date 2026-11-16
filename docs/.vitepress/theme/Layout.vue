<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import LanguageSwitch from './components/LanguageSwitch.vue'
import AskBot from './components/AskBot.vue'

const { Layout } = DefaultTheme

// If docs/public/background.jpg exists it is shown at the side.
// If not, the soft Palestinian flag is shown instead.
const photoMissing = ref(false)
onMounted(() => {
  const test = new Image()
  test.onerror = () => (photoMissing.value = true)
  test.src = withBase('/background.jpg')
})
</script>

<template>
  <Layout>
    <template #layout-top>
      <template v-if="!photoMissing">
        <img class="bg-photo bg-sides" :src="withBase('/background.jpg')" alt="" aria-hidden="true" />
        <img class="bg-photo bg-top" :src="withBase('/background.jpg')" alt="" aria-hidden="true" />
      </template>
      <svg v-else class="flag-bg" viewBox="0 0 900 450" aria-hidden="true" focusable="false">
        <rect width="900" height="150" fill="#000" />
        <rect y="150" width="900" height="150" fill="#fff" />
        <rect y="300" width="900" height="150" fill="#009736" />
        <polygon points="0,0 300,225 0,450" fill="#ee2a35" />
      </svg>
    </template>
    <template #layout-bottom><AskBot /></template>
    <template #nav-bar-content-after><LanguageSwitch /></template>
    <template #nav-screen-content-after><LanguageSwitch /></template>
  </Layout>
</template>

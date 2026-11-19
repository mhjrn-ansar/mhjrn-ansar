<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import AskBot from './components/AskBot.vue'

const { Layout } = DefaultTheme

// If docs/public/background.jpg exists it is shown at the side.
// If not, the soft Palestinian flag is shown instead.
const photoMissing = ref(false)
// The Malay version is not translated yet: it is listed in the language menu but cannot be clicked.
let watcher: MutationObserver | null = null
let raf = 0
function lockMalay() {
  document.querySelectorAll('.VPNav a[href]').forEach((a) => {
    if (/\/ms(\/|$)/.test(a.getAttribute('href') || '') && !a.hasAttribute('aria-disabled')) {
      a.setAttribute('aria-disabled', 'true')
      a.setAttribute('tabindex', '-1')
    }
  })
}
function blockLocked(e: Event) {
  const a = (e.target as Element | null)?.closest?.('a[aria-disabled="true"]')
  if (a) { e.preventDefault(); e.stopPropagation() }
}
onMounted(() => {
  lockMalay()
  watcher = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(lockMalay) })
  watcher.observe(document.querySelector('.VPNav') || document.body, { childList: true, subtree: true })
  document.addEventListener('click', blockLocked, true)
})
onBeforeUnmount(() => {
  watcher?.disconnect()
  document.removeEventListener('click', blockLocked, true)
})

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
  </Layout>
</template>

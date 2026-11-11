<script setup lang="ts">
import { computed } from 'vue'
import { useLang, ui } from '../i18n'

const props = defineProps<{ cards: any[] }>()
const { L } = useLang()
const t = computed(() => ui[L.value])
const people = computed(() => props.cards.reduce((sum, c) => sum + (c.size || 0), 0))
</script>

<template>
  <p v-if="cards.length" class="stats">
    <span><strong>{{ cards.length }}</strong> {{ t.statFamilies(cards.length) }}</span>
    <span v-if="people"><strong>{{ people }}</strong> {{ t.statPeople }}</span>
  </p>
</template>

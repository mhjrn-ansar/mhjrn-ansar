<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLang, pick, ui, STATUS } from '../i18n'

const props = defineProps<{ cards: any[]; areas: any[] }>()
const { L } = useLang()
const t = computed(() => ui[L.value])
const q = ref('')
const area = ref('')
const members = ref('')
const status = ref('') // '' = any, otherwise new / helped / adopted // '' = any number, otherwise e.g. '5'

const usedAreas = computed(() => props.areas.filter((a) => props.cards.some((c) => c.area.code === a.code)))
// Only sizes that really exist, from smallest to largest.
const sizes = computed(() => [...new Set(props.cards.map((c) => c.size).filter(Boolean))].sort((a: number, b: number) => a - b))
const usedStatuses = computed(() => Object.keys(STATUS).filter((k) => props.cards.some((c) => c.help === k)))
const label = (c: any) => pick(c.name, L.value)?.text ?? c.id

const results = computed(() => {
  const needle = q.value.trim().toLowerCase()
  return props.cards
    .filter(
      (c) =>
        (!area.value || c.area.code === area.value) &&
        (!members.value || c.size === Number(members.value)) &&
        (!status.value || c.help === status.value) &&
        (!needle || `${c.name.en} ${c.name.ar}`.toLowerCase().includes(needle)),
    )
    .sort((a, b) => label(a).localeCompare(label(b), L.value))
})
</script>

<template>
  <section class="page-box wide">
    <div v-if="usedStatuses.length" class="legend">
      <ul>
        <li v-for="k in usedStatuses" :key="k"><span class="status" :class="'s-' + k"><span aria-hidden="true">{{ STATUS[k].icon }}</span> {{ t[STATUS[k].key] }}</span> <span class="legend-text">{{ t[STATUS[k].legend] }}</span></li>
      </ul>
      <p>{{ t.legendNote }}</p>
    </div>
    <div class="filters">
      <div>
        <label for="q">{{ t.search }}</label>
        <input id="q" v-model="q" type="search" autocomplete="off" />
      </div>
      <div>
        <label for="area">{{ t.area }}</label>
        <select id="area" v-model="area">
          <option value="">{{ t.allAreas }}</option>
          <option v-for="a in usedAreas" :key="a.code" :value="a.code">{{ a[L] || a.en }}</option>
        </select>
      </div>
      <div>
        <label for="members">{{ t.members }}</label>
        <select id="members" v-model="members">
          <option value="">{{ t.anyMembers }}</option>
          <option v-for="n in sizes" :key="n" :value="String(n)">{{ t.people(n) }}</option>
        </select>
      </div>
      <div v-if="usedStatuses.length">
        <label for="status">{{ t.statusFilter }}</label>
        <select id="status" v-model="status">
          <option value="">{{ t.anyStatus }}</option>
          <option v-for="k in usedStatuses" :key="k" :value="k">{{ STATUS[k].icon }} {{ t[STATUS[k].key] }}</option>
        </select>
      </div>
    </div>
    <p class="count" aria-live="polite">{{ t.showing(results.length) }}</p>
    <div class="grid"><FamilyCard v-for="(c, i) in results" :key="c.id" :family="c" :style="{ '--i': Math.min(i, 10) }" /></div>
    <p v-if="!results.length">{{ t.none }}</p>
  </section>
</template>

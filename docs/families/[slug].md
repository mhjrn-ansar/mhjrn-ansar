---
layout: page
---

<script setup>
import { useData } from 'vitepress'
const { params } = useData()
</script>

<FamilyProfile :family="params.family" />

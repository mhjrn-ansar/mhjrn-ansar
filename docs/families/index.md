---
layout: page
title: Meet the Families
---

<script setup>
import { data } from './families.data'
</script>

<PageBox>

# Meet the Families

Each family has a name, a story, and a life beyond the headlines. Take your time. Choose a family to get to know them.

</PageBox>

<FamilyDirectory :cards="data.cards" :areas="data.areas" />

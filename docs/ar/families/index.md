---
layout: page
title: تعرّف على العائلات
---

<script setup>
import { data } from '../../families/families.data'
</script>

<PageBox>

# تعرّف على العائلات

لكل عائلة اسم وقصة وحياة تتجاوز عناوين الأخبار. خذ وقتك، واختر عائلة لتتعرّف عليها.

</PageBox>

<FamilyDirectory :cards="data.cards" :areas="data.areas" />

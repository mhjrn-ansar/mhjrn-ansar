---
layout: page
title: الرئيسية
---

<script setup>
import { data } from '../families/families.data'
</script>

<HeroBox>

# حملة المهاجرين والأنصار

منصّة تقوّي روابط الأخوّة بينك وبين إخواننا وأخواتنا في غزة، مستلهمةً من الأخوّة بين المهاجرين والأنصار

[تعرّف على العائلات](/ar/families/){.big-button}

</HeroBox>

<PageBox><StatsStrip :cards="data.cards" /></PageBox>

<section class="wrap intro-split">
<div class="intro-text">

## مقدمة

حملة تبنّي الأسر في جباليا

هدفنا أن ترتبط الأسر المسلمة من جميع أنحاء العالم برابط الأخوّة مع كل الأسر المسلمة المظلومة، كأخوّة **المهاجرين والأنصار**.

</div>
<div class="intro-video">
<div class="video-ratio">
<iframe src="https://www.youtube-nocookie.com/embed/7lhtZO8ceX8" title="فيديو حملة المهاجرين والأنصار" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>
<p class="video-note"><a href="https://www.youtube.com/watch?v=7lhtZO8ceX8" target="_blank" rel="noopener">الفيديو لا يعمل؟ شاهده على يوتيوب</a></p>
</div>
</section>

<FeaturedFamilies :cards="data.cards" :count="2" />

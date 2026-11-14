---
layout: page
title: Home
---

<script setup>
import { data } from './families/families.data'
</script>

<HeroBox>

# Muhajirin & Ansar Campaign

Providing a platform that strengthens the bonds of brotherhood between you and our brothers and sisters in Gaza, inspired by the brotherhood between the Muhajirin and Ansar

[Meet the Families](/families/){.big-button}

</HeroBox>

<PageBox><StatsStrip :cards="data.cards" /></PageBox>

<section class="wrap intro-split">
<div class="intro-text">

## Introduction

Jabalia Foster Family Campaign

Our aim is for Muslim families from all over the world to be joined in brotherhood with all oppressed Muslim families, like the **Brotherhood of the Muhajirin and Ansar**.

</div>
<div class="intro-video">
<div class="video-ratio">
<iframe src="https://www.youtube-nocookie.com/embed/7lhtZO8ceX8" title="Muhajirin & Ansar Campaign video" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>
<p class="video-note"><a href="https://www.youtube.com/watch?v=7lhtZO8ceX8" target="_blank" rel="noopener">Video not playing? Watch it on YouTube</a></p>
</div>
</section>

<FeaturedFamilies :cards="data.cards" :count="2" />

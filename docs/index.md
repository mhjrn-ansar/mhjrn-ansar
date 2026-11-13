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

<FeaturedFamilies :cards="data.cards" />

<PageBox>

## Introduction

Our mission is to foster meaningful bonds of solidarity between Muslim families worldwide and those facing hardship, guided by the example of the Muhajirin and Ansar
[![
Gaza brotherhood Campaign | Kempen Persaudaraan Gaza | حملة التبني العائلي في غزة](https://www.youtube.com/watch?v=7lhtZO8ceX8)](https://www.youtube.com/watch?v=7lhtZO8ceX8)

</PageBox>

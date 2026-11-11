---
layout: page
title: Home
---

<script setup>
import { data } from './families/families.data'
</script>

<HeroBox>

# Behind every headline are families with names, stories, and dreams.

This website is a place to meet families living in Gaza, Palestine. You can learn their names, read their stories, discover what they love, and see who they are beyond what they are going through.

Every family here has chosen to be introduced, and their words are shared with their approval.

[Meet the Families](/families/){.big-button}

</HeroBox>

<PageBox><StatsStrip :cards="data.cards" /></PageBox>

<FeaturedFamilies :cards="data.cards" />

<PageBox>

## Getting to know them, and reaching out

Some families have chosen to share a way to say hello, or a verified way to support them. You will find these at the bottom of their pages, after you have met them. [Read how it works](/faq).

</PageBox>

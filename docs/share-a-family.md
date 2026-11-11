---
layout: page
title: Share a Family
---

<script setup>
import { data } from './families/families.data'
</script>

<PageBox>

# Share a Family

Do you know a family who would like to be introduced here? Tell us about them using the form below. It takes about five minutes.

Please only share a family's details if they have agreed. We will contact them, confirm their consent, and review the text with them before anything is published.

<ShareForm :url="data.settings.formUrl" />

</PageBox>

---
layout: page
title: شارك عائلة
---

<script setup>
import { data } from '../families/families.data'
</script>

<PageBox>

# شارك عائلة

هل تعرف عائلة تودّ أن تُعرَّف بها هنا؟ أخبرنا عنها عبر النموذج أدناه. يستغرق نحو خمس دقائق.

يرجى ألا تشارك تفاصيل عائلة إلا إذا وافقت. سنتواصل معها ونتأكد من موافقتها ونراجع النص معها قبل نشر أي شيء.

<ShareForm :url="data.settings.formUrl" />

</PageBox>

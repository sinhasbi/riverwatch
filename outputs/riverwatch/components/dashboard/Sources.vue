<script setup lang="ts">
import { ExternalLink } from 'lucide-vue-next'

const sources = [
  { label: "即時水位", url: "https://data.gov.tw/dataset/25768" },
  { label: "測站站況", url: "https://data.gov.tw/dataset/22227" },
  { label: "集水區雨量", url: "https://data.gov.tw/dataset/178989" },
]
</script>

<template>
  <footer>
    <span>RiverWatch</span>
    <a
      v-for="source in sources"
      :key="source.url"
      :href="source.url"
      target="_blank"
      rel="noopener"
    >
      {{ source.label }}<ExternalLink :size="12" />
    </a>
  </footer>
</template>

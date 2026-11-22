<script setup lang="ts">
import { Map as MapIcon } from 'lucide-vue-next'
</script>

<template>
  <article class="panel flood-history-panel">
    <header class="panel-head">
      <div>
        <h2><MapIcon :size="19" />歷史淹水地圖</h2>
        <p>日期清單僅列出水利署已公開的調查事件。</p>
      </div>
      <a class="secondary" href="https://data.gov.tw/dataset/25770" target="_blank" rel="noopener">水利署資料來源</a>
    </header>
    <ClientOnly>
      <LazyFloodMap />
      <template #fallback>
        <div class="map-shell placeholder">地圖載入中</div>
      </template>
    </ClientOnly>
  </article>
</template>

<script setup lang="ts">
import { MapPin } from 'lucide-vue-next'

const monitor = useMonitor()
const { page, pageCount, stations, nextPage, previousPage } = useStationPagination()
</script>

<template>
  <article class="panel station-panel">
    <header class="panel-head">
      <div>
        <h2><MapPin :size="19" />監測站清單</h2>
        <p>點選測站查看詳細資料</p>
      </div>
    </header>

    <StationFilters v-model:query="monitor.query" v-model:filter="monitor.filter" />

    <div class="station-list">
      <StationRow
        v-for="station in stations"
        :key="station.id"
        :station="station"
        :status="monitor.statuses.get(station.id)"
        :selected="station.id === monitor.selectedId"
        @select="monitor.selectedId = $event"
      />
      <p v-if="!stations.length" class="empty-list">未找到符合條件的測站。</p>
    </div>

    <div class="pagination">
      <button class="secondary" :disabled="page <= 1" @click="previousPage">上一頁</button>
      <span>{{ page }} / {{ pageCount }}</span>
      <button class="secondary" :disabled="page >= pageCount" @click="nextPage">下一頁</button>
    </div>
  </article>
</template>

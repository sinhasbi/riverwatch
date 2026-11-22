<script setup lang="ts">
import { Video } from "lucide-vue-next";
import type { DashboardView } from "~/shared/dashboard";

const view = ref<DashboardView>("overview");
const { hours, rainTotal, station, status, end, water, rain, rainAvailable } =
  useStationTrends();
</script>

<template>
  <DashboardShell v-model="view">
    <MonitorSummary
      v-if="view === 'overview'"
      :hours="hours"
      :rain-total="rainTotal"
    />

    <!-- 切離總覽時保留測站清單與頁碼，地圖則由裡層 v-if 卸載。 -->
    <section v-show="view === 'overview'" class="monitor-grid">
      <MonitorMapPanel v-if="view === 'overview'" />
      <StationListPanel />
    </section>

    <StationTrendsPanel
      v-if="view === 'overview'"
      v-model:hours="hours"
      :station="station"
      :status="status"
      :end="end"
      :water="water"
      :rain="rain"
      :rain-available="rainAvailable"
    />

    <FloodHistoryPanel v-else-if="view === 'flood'" />

    <section v-else class="panel">
      <header class="panel-head">
        <h2><Video :size="19" />串流播放器</h2>
      </header>
      <ClientOnly><LazyCameraPanel /></ClientOnly>
    </section>
  </DashboardShell>
</template>

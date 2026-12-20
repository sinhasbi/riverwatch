<script setup lang="ts">
import type { DashboardView } from "~/shared/dashboard";

const view = ref<DashboardView>("overview");
const { hours, rainTotal, station, status, end, water, rain, rainAvailable, isDemo } =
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
      :is-demo="isDemo"
    />

    <FloodHistoryPanel v-else />
  </DashboardShell>
</template>

<script setup lang="ts">
import { LocateFixed, Map as MapIcon } from "lucide-vue-next";
import { statusLabels } from "~/shared/river";

const monitor = useMonitor();
const riverMap = ref<{ reset: () => void }>();

function resetView() {
  riverMap.value?.reset();
}
</script>

<template>
  <article class="panel">
    <header class="panel-head">
      <div>
        <h2>
          <MapIcon :size="19" />河川監測地圖
        </h2>
        <p v-if="monitor.snapshot">
          {{ monitor.visible.length }} 個測站
          <span v-if="monitor.isDemo" class="badge watch">示範資料 · 非實測</span>
        </p>
      </div>
      <button class="secondary" @click="resetView">
        <LocateFixed :size="16" />重設視角
      </button>
    </header>
    <ClientOnly>
      <RiverMap ref="riverMap" />
      <template #fallback
        ><div class="map-shell placeholder">地圖載入中</div></template
      >
    </ClientOnly>
    <div class="legend" aria-label="測站狀態圖例">
      <span v-for="(label, status) in statusLabels" :key="status">
        <i :class="status"></i>{{ label }}
      </span>
    </div>
  </article>
</template>

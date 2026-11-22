<script setup lang="ts">
import { useRiverMap } from "~/composables/client/useRiverMap";

const host = useTemplateRef<HTMLElement>("host");
const { reset, tileError } = useRiverMap(host);
defineExpose({ reset });
</script>

<template>
  <div class="map-shell">
    <div ref="host" class="map-canvas" aria-label="河川測站互動地圖"></div>
    <div v-if="tileError" class="map-message">底圖載入受限，仍可選取測站。</div>
  </div>
</template>

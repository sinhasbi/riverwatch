<script setup lang="ts">
import { useTrendChart } from "~/composables/client/useTrendChart";
import type { TrendChartData } from "~/utils/trendChartOptions";

const props = defineProps<TrendChartData>();
const host = useTemplateRef<HTMLElement>("host");
useTrendChart(host, props);
</script>

<template>
  <div
    ref="host"
    class="chart"
    role="img"
    :aria-label="mode === 'water' ? '水位時間序列' : '逐時雨量長條圖'"
  ></div>
</template>

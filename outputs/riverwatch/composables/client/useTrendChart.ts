import { init, use, type ECharts } from "echarts/core";
import { LineChart, BarChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { trendChartOptions, type TrendChartData } from "~/utils/trendChartOptions";

use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
  CanvasRenderer,
]);

export function useTrendChart(host: Ref<HTMLElement | null>, data: TrendChartData) {
  let chart: ECharts | undefined;
  let resize: ResizeObserver | undefined;
  function draw() {
    chart?.setOption(trendChartOptions(data), { notMerge: true });
  }

  onMounted(() => {
    if (!host.value) return;
    chart = init(host.value);
    resize = new ResizeObserver(() => chart?.resize());
    resize.observe(host.value);
    draw();
  });
  watch(
    () => [data.points, data.mode, data.hours, data.end, data.threshold],
    draw,
  );
  onBeforeUnmount(() => {
    resize?.disconnect();
    chart?.dispose();
  });
}

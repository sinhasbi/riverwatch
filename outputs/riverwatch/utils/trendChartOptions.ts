import type { EChartsOption } from "echarts";
import { clock, dateTime, type Point } from "~/shared/river";

export interface TrendChartData {
  points: Point[];
  mode: "water" | "rain";
  hours: number;
  end: number;
  threshold?: number | null;
}

export function trendChartOptions(data: TrendChartData): EChartsOption {
  const rain = data.mode === "rain";
  const min = data.end - data.hours * 3600_000;
  const points = data.points.filter((p) => p[0] >= min && p[0] <= data.end);
  const accent = rain ? "#67a7f5" : "#2074df";
  return {
    animation: false,
    grid: { left: 43, right: 19, top: 16, bottom: 31 },
    tooltip: {
      trigger: "axis",
      confine: true,
      axisPointer: {
        label: { formatter: (p) => dateTime.format(Number(p.value)) },
      },
    },
    xAxis: {
      type: "time",
      min,
      max: data.end,
      splitNumber: 5,
      axisLine: { lineStyle: { color: "#dce6ee" } },
      axisLabel: {
        color: "#63778b",
        formatter: (v: number) =>
          data.hours > 24 ? dateTime.format(v) : clock.format(v),
        hideOverlap: true,
      },
      axisTick: { show: false },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value",
      scale: !rain,
      splitNumber: 4,
      axisLabel: { color: "#63778b" },
      splitLine: { lineStyle: { color: "#eaf0f5", type: "dashed" } },
    },
    series: rain
      ? [
          {
            name: "時雨量（mm）",
            type: "bar",
            data: points,
            barMaxWidth: 15,
            itemStyle: { color: accent, borderRadius: [3, 3, 0, 0] },
          },
        ]
      : [
          {
            name: "水位（m）",
            type: "line",
            data: points,
            smooth: false,
            showSymbol: points.length < 3,
            itemStyle: { color: accent },
            lineStyle: { width: 2.5 },
            areaStyle: {
              color: {
                type: "linear",
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: "#287cea45" },
                  { offset: 1, color: "#287cea02" },
                ],
              },
            },
            markLine:
              data.threshold == null || !points.length
                ? undefined
                : {
                    symbol: "none",
                    label: { show: false },
                    lineStyle: { color: "#db4c54" },
                    data: [{ name: "一級警戒線", yAxis: data.threshold }],
                  },
          },
        ],
  };
}

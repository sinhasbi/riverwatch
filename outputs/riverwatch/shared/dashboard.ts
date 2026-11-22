export type DashboardView = "overview" | "flood" | "camera";

export const trendHours = [6, 24, 48] as const;

export type TrendHours = (typeof trendHours)[number];
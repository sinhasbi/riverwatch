export type DashboardView = "overview" | "flood";

export const trendHours = [6, 24, 48] as const;

export type TrendHours = (typeof trendHours)[number];

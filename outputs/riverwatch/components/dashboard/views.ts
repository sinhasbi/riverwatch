import { Layers3, LayoutDashboard } from 'lucide-vue-next'
import type { DashboardView } from '~/shared/dashboard'

export const dashboardViews = {
  overview: {
    label: '監測總覽',
    title: '智慧河川監控平台',
    icon: LayoutDashboard,
    description: '掌握河川水位、集水區雨量及測站警戒狀態。',
  },
  flood: {
    label: '歷史淹水',
    title: '歷史淹水',
    icon: Layers3,
    description: '依事件日期查閱水利署歷史淹水調查。',
  },
} satisfies Record<DashboardView, { label: string; title: string; icon: typeof LayoutDashboard; description: string }>

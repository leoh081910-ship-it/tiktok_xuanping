/**
 * 双周期对比组件模块
 *
 * @module components/v4.0/dual-period
 */

// 主容器
export { DualPeriodDashboard } from './DualPeriodDashboard';

// 组件
export { PeriodSelector } from './components/PeriodSelector';
export { MetricCards } from './components/MetricCards';
export { ComparisonTable } from './components/ComparisonTable';

// 图表
export { GrowthDistributionChart } from './charts/GrowthDistributionChart';
export { RankChangeScatter } from './charts/RankChangeScatter';

// Hooks
export {
  useDualPeriodData,
  useAvailablePeriods,
  clearDualPeriodCache,
} from './hooks/useDualPeriodData';

// 类型重导出
export type {
  PeriodInfo,
  ProductInfo,
  PeriodProductData,
  DiffData,
  TrendAnalysis,
  TrendDirection,
  DarkHorseCriteria,
  DarkHorseResult,
  DualPeriodProduct,
  DualPeriodStats,
  DualPeriodRequest,
  DualPeriodResponse,
} from '@/types/dual-period';

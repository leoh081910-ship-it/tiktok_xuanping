/**
 * 分析模块 - 双周期对比核心算法
 *
 * @module lib/v4.0/analysis
 */

// DiffCalculator
export {
  DiffCalculator,
  DEFAULT_NORMALIZATION_CONFIG,
} from './DiffCalculator';
export type {
  PeriodType,
  NormalizationConfig,
} from './DiffCalculator';

// TrendAnalyzer
export { TrendAnalyzer } from './TrendAnalyzer';

// DarkHorseDetector
export {
  DarkHorseDetector,
  DEFAULT_DARK_HORSE_CRITERIA,
} from './DarkHorseDetector';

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

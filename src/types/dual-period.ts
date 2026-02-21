/**
 * 双周期对比相关类型定义
 * @module types/dual-period
 */

import type { Database } from './supabase';

// 数据库表类型
export type Period = Database['public']['Tables']['periods']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type PeriodProduct = Database['public']['Tables']['period_products']['Row'];

/**
 * 周期信息（简化版）
 */
export interface PeriodInfo {
  id: string;
  periodDate: string;
  periodType: 'day' | 'week' | 'month';
  year: number;
  month?: number;
  weekNumber?: number;
  dateStart: string;
  dateEnd: string;
  country: string;
}

/**
 * 产品信息（简化版）
 */
export interface ProductInfo {
  id: string;
  productId: string;
  title: string;
  category?: string;
  subCategory?: string;
  imageUrl?: string;
}

/**
 * 周期产品快照数据
 */
export interface PeriodProductData {
  id: string;
  periodId: string;
  productId: string;

  // 排名
  rankTotal?: number;
  rankVideo?: number;
  rankInfluencer?: number;
  rankLive?: number;
  rankCard?: number;
  rankNew?: number;
  rankGmv?: number;
  rankSurge?: number;
  rankOpportunity?: number;
  rankKeyword?: number;

  // 销售
  sales?: number;
  gmv?: number;
  priceMin?: number;
  priceMax?: number;
  priceMedian?: number;

  // 评分
  scoreSocialBuzz?: number;
  scorePriceArbitrage?: number;
  scoreMarketValidation?: number;
  scoreVisualTrend?: number;
  scoreVideoEngagement?: number;
  scorePriceCompetitive?: number;
  scoreGrowthPotential?: number;
  scoreReviewQuality?: number;
  scoreTotal?: number;

  // 标记
  isNew?: boolean;
  isRising?: boolean;
  isDarkHorse?: boolean;

  // 视频素材
  videoUrls?: string[];

  createdAt: string;
}

/**
 * 差异计算结果
 */
export interface DiffData {
  /** 是否新上榜 */
  isNewEntry: boolean;

  /** 是否已下榜 */
  isDropped: boolean;

  /** 销量增长率（百分比） */
  growthRate: number | null;

  /** GMV增长率（百分比） */
  gmvGrowthRate: number | null;

  /** 排名变化（正数=上升） */
  rankChange: number | null;

  /** 参考期排名 */
  referenceRank: number | null;

  /** 参考期销量 */
  referenceSales: number | null;

  /** 参考期GMV */
  referenceGmv: number | null;

  /** 参考期ID */
  referencePeriodId: string | null;

  /** 是否有视频素材更替 */
  hasAssetChange: boolean;

  /** 新增的视频素材 */
  newAssets: string[];

  /** 被替换的视频素材 */
  replacedAssets: string[];
}

/**
 * 趋势方向
 */
export type TrendDirection = 'rising' | 'falling' | 'stable' | 'volatile';

/**
 * 趋势分析结果
 */
export interface TrendAnalysis {
  /** 趋势方向 */
  direction: TrendDirection;

  /** 趋势强度（0-100） */
  strength: number;

  /** 动量分数（-100到100） */
  momentum: number;

  /** 一致性分数（0-100） */
  consistency: number;

  /** 平均排名 */
  avgRank: number;

  /** 排名斜率（负值表示上升） */
  rankSlope: number;

  /** 平均销量 */
  avgSales: number;

  /** 销量增长率 */
  salesGrowthRate: number;

  /** 预测下期排名 */
  predictedNextRank?: number;

  /** 预测下期销量 */
  predictedNextSales?: number;

  /** 预测置信度（0-100） */
  confidence: number;

  /** 数据点数量 */
  dataPoints: number;
}

/**
 * 黑马识别标准
 */
export interface DarkHorseCriteria {
  /** 最小增长率（默认50%） */
  minGrowthRate: number;

  /** 最小排名变化（默认10位） */
  minRankChange: number;

  /** 最小机会分数（默认70） */
  minOpportunityScore: number;

  /** 参考期排名范围（默认11-100） */
  referenceRankRange: [number, number];

  /** 本期最大排名（默认50） */
  maxCurrentRank: number;
}

/**
 * 黑马识别结果
 */
export interface DarkHorseResult {
  /** 是否为黑马 */
  isDarkHorse: boolean;

  /** 置信度（0-100） */
  confidence: number;

  /** 识别理由 */
  reasons: string[];

  /** 综合得分 */
  score: number;

  /** 满足的条件数 */
  conditionsMet: number;

  /** 总条件数 */
  totalConditions: number;
}

/**
 * 双周期对比产品数据
 */
export interface DualPeriodProduct {
  /** 产品基本信息 */
  product: ProductInfo;

  /** 本期数据 */
  current: PeriodProductData;

  /** 参考期数据（可能为null） */
  reference: PeriodProductData | null;

  /** 差异计算结果 */
  diff: DiffData;

  /** 趋势分析结果 */
  trend?: TrendAnalysis;

  /** 黑马识别结果 */
  darkHorse?: DarkHorseResult;
}

/**
 * 双周期对比统计
 */
export interface DualPeriodStats {
  /** 产品总数 */
  total: number;

  /** 新上榜数 */
  newEntries: number;

  /** 上升产品数 */
  rising: number;

  /** 下降产品数 */
  falling: number;

  /** 黑马产品数 */
  darkHorses: number;

  /** 平均增长率 */
  avgGrowth: number;

  /** 最高增长率 */
  maxGrowth: number;

  /** 最低增长率 */
  minGrowth: number;
}

/**
 * 双周期对比请求参数
 */
export interface DualPeriodRequest {
  /** 当前周期ID */
  currentPeriodId: string;

  /** 参考周期ID */
  referencePeriodId: string;

  /** 筛选条件 */
  filters?: {
    categories?: string[];
    minScore?: number;
    viewMode?: 'all' | 'new' | 'rising' | 'darkhorse';
  };

  /** 排序方式 */
  sortBy?: 'growth' | 'rankChange' | 'score' | 'sales';

  /** 排序方向 */
  sortOrder?: 'asc' | 'desc';
}

/**
 * 双周期对比响应
 */
export interface DualPeriodResponse {
  /** 产品列表 */
  products: DualPeriodProduct[];

  /** 统计数据 */
  stats: DualPeriodStats;

  /** 当前周期信息 */
  currentPeriod: PeriodInfo;

  /** 参考周期信息 */
  referencePeriod: PeriodInfo;
}

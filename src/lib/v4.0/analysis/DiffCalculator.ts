/**
 * 差异计算引擎
 * 计算双周期对比中的排名变化、增长率、素材更替等
 *
 * @module lib/v4.0/analysis/DiffCalculator
 */

import type {
  PeriodProductData,
  DiffData,
  PeriodInfo,
} from '@/types/dual-period';

/**
 * 周期类型
 */
export type PeriodType = 'day' | 'week' | 'month';

/**
 * 标准化配置
 */
export interface NormalizationConfig {
  /** 目标周期类型 */
  targetType: PeriodType;
  /** 天数映射 */
  daysMap: Record<PeriodType, number>;
}

/**
 * 默认标准化配置（标准化为周数据）
 */
export const DEFAULT_NORMALIZATION_CONFIG: NormalizationConfig = {
  targetType: 'week',
  daysMap: {
    day: 7,      // 日数据 × 7 = 周数据
    week: 1,     // 周数据保持不变
    month: 0.25, // 月数据 ÷ 4 = 周数据（简化计算）
  },
};

/**
 * 差异计算器
 *
 * 核心功能：
 * 1. 计算排名变化（正数表示排名上升）
 * 2. 计算销量/GMV增长率（支持周期对齐）
 * 3. 检测视频素材更替
 * 4. 识别新品
 */
export class DiffCalculator {
  /**
   * 标准化配置
   */
  private static config: NormalizationConfig = DEFAULT_NORMALIZATION_CONFIG;

  /**
   * 设置标准化配置
   */
  static setConfig(config: Partial<NormalizationConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 计算单个产品的差异数据
   *
   * @param current - 本期数据
   * @param reference - 参考期数据（null表示新品）
   * @param options - 计算选项
   * @returns 差异计算结果
   *
   * @example
   * ```typescript
   * const diff = DiffCalculator.calculateDiff(current, reference);
   * console.log(diff.rankChange); // 33 (上升33位)
   * console.log(diff.growthRate); // 25.5 (增长25.5%)
   * ```
   */
  static calculateDiff(
    current: PeriodProductData,
    reference: PeriodProductData | null,
    options?: {
      currentPeriod?: PeriodInfo;
      referencePeriod?: PeriodInfo;
    }
  ): DiffData {
    // 新品检测
    if (reference == null) {
      return {
        isNewEntry: true,
        isDropped: false,
        growthRate: null,
        gmvGrowthRate: null,
        rankChange: null,
        referenceRank: null,
        referenceSales: null,
        referenceGmv: null,
        referencePeriodId: null,
        hasAssetChange: false,
        newAssets: current.videoUrls ?? [],
        replacedAssets: [],
      };
    }

    // 计算排名变化（正数表示排名上升，即数值变小）
    const rankChange =
      reference.rankTotal != null && current.rankTotal != null
        ? reference.rankTotal - current.rankTotal
        : null;

    // 计算增长率（支持周期对齐）
    const growthRate = this.calculateAlignedGrowth(
      current.sales ?? 0,
      reference.sales ?? 0,
      options?.currentPeriod?.periodType ?? 'week',
      options?.referencePeriod?.periodType ?? 'week'
    );

    const gmvGrowthRate = this.calculateAlignedGrowth(
      current.gmv ?? 0,
      reference.gmv ?? 0,
      options?.currentPeriod?.periodType ?? 'week',
      options?.referencePeriod?.periodType ?? 'week'
    );

    // 检测素材更替
    const assetChange = this.detectAssetChange(
      current.videoUrls ?? [],
      reference.videoUrls ?? []
    );

    return {
      isNewEntry: false,
      isDropped: false,
      growthRate,
      gmvGrowthRate,
      rankChange,
      referenceRank: reference.rankTotal ?? null,
      referenceSales: reference.sales ?? null,
      referenceGmv: reference.gmv ?? null,
      referencePeriodId: reference.periodId,
      hasAssetChange: assetChange.hasChange,
      newAssets: assetChange.newAssets,
      replacedAssets: assetChange.replacedAssets,
    };
  }

  /**
   * 计算周期对齐后的增长率
   *
   * 当本期和参考期类型不同时（如7天 vs 28天），
   * 需要将数据标准化到相同周期后再计算增长率
   *
   * @param currentValue - 本期数值
   * @param referenceValue - 参考期数值
   * @param currentType - 本期周期类型
   * @param referenceType - 参考期周期类型
   * @returns 对齐后的增长率（百分比）
   *
   * @example
   * ```typescript
   * // 本期：周销量1000，参考期：月销量4000
   * const growth = DiffCalculator.calculateAlignedGrowth(
   *   1000, 4000, 'week', 'month'
   * );
   * // 4000月销 ≈ 1000周销，增长率 = 0%
   * ```
   */
  static calculateAlignedGrowth(
    currentValue: number,
    referenceValue: number,
    currentType: PeriodType,
    referenceType: PeriodType
  ): number | null {
    // 参考值为0或null，无法计算
    if (referenceValue == null || referenceValue === 0) {
      return null;
    }

    // 标准化到目标周期
    const normalizedCurrent = this.normalizeToWeekly(currentValue, currentType);
    const normalizedReference = this.normalizeToWeekly(
      referenceValue,
      referenceType
    );

    // 计算增长率
    const growthRate =
      ((normalizedCurrent - normalizedReference) / normalizedReference) * 100;

    // 保留两位小数
    return Math.round(growthRate * 100) / 100;
  }

  /**
   * 标准化为周数据
   *
   * @param value - 原始数值
   * @param periodType - 周期类型
   * @returns 标准化后的数值
   */
  static normalizeToWeekly(value: number, periodType: PeriodType): number {
    const factor = this.config.daysMap[periodType];
    return value * factor;
  }

  /**
   * 批量计算差异
   *
   * @param currentProducts - 本期产品列表
   * @param referenceProducts - 参考期产品映射（key: productId）
   * @param options - 计算选项
   * @returns 差异数据映射（key: productId）
   */
  static calculateDiffBatch(
    currentProducts: PeriodProductData[],
    referenceProducts: Map<string, PeriodProductData>,
    options?: {
      currentPeriod?: PeriodInfo;
      referencePeriod?: PeriodInfo;
    }
  ): Map<string, DiffData> {
    const result = new Map<string, DiffData>();

    for (const current of currentProducts) {
      const reference = referenceProducts.get(current.productId) ?? null;
      const diff = this.calculateDiff(current, reference, options);
      result.set(current.productId, diff);
    }

    return result;
  }

  /**
   * 检测视频素材更替
   *
   * @param currentUrls - 本期视频链接
   * @param referenceUrls - 参考期视频链接
   * @returns 素材变化检测结果
   */
  static detectAssetChange(
    currentUrls: string[],
    referenceUrls: string[]
  ): {
    hasChange: boolean;
    newAssets: string[];
    replacedAssets: string[];
  } {
    // 标准化URL（去除查询参数）
    const normalizeUrl = (url: string): string => {
      try {
        const urlObj = new URL(url);
        return `${urlObj.origin}${urlObj.pathname}`;
      } catch {
        return url;
      }
    };

    const normalizedCurrent = new Set(currentUrls.map(normalizeUrl));
    const normalizedReference = new Set(referenceUrls.map(normalizeUrl));

    // 新增素材
    const newAssets = currentUrls.filter(
      (url) => !normalizedReference.has(normalizeUrl(url))
    );

    // 被替换的素材（参考期有但本期没有）
    const replacedAssets = referenceUrls.filter(
      (url) => !normalizedCurrent.has(normalizeUrl(url))
    );

    return {
      hasChange: newAssets.length > 0 || replacedAssets.length > 0,
      newAssets,
      replacedAssets,
    };
  }

  /**
   * 计算排名变化等级
   *
   * @param rankChange - 排名变化值
   * @returns 变化等级描述
   */
  static getRankChangeLevel(rankChange: number | null): {
    level: 'skyrocketing' | 'rising' | 'stable' | 'falling' | 'plummeting';
    label: string;
  } {
    if (rankChange == null) {
      return { level: 'stable', label: '新上榜' };
    }

    if (rankChange >= 50) {
      return { level: 'skyrocketing', label: '飙升' };
    }
    if (rankChange >= 10) {
      return { level: 'rising', label: '上升' };
    }
    if (rankChange <= -50) {
      return { level: 'plummeting', label: '暴跌' };
    }
    if (rankChange <= -10) {
      return { level: 'falling', label: '下降' };
    }

    return { level: 'stable', label: '持平' };
  }

  /**
   * 计算增长率等级
   *
   * @param growthRate - 增长率
   * @returns 增长等级描述
   */
  static getGrowthLevel(growthRate: number | null): {
    level: 'explosive' | 'high' | 'moderate' | 'low' | 'negative' | 'none';
    label: string;
    color: string;
  } {
    if (growthRate == null) {
      return { level: 'none', label: '无数据', color: '#9CA3AF' };
    }

    if (growthRate >= 100) {
      return { level: 'explosive', label: '爆发增长', color: '#10B981' };
    }
    if (growthRate >= 50) {
      return { level: 'high', label: '高速增长', color: '#34D399' };
    }
    if (growthRate >= 10) {
      return { level: 'moderate', label: '稳定增长', color: '#6EE7B7' };
    }
    if (growthRate >= 0) {
      return { level: 'low', label: '微增', color: '#A7F3D0' };
    }

    return { level: 'negative', label: '下降', color: '#EF4444' };
  }
}

// 导出默认实例
export default DiffCalculator;

/**
 * 黑马识别器
 * 基于多维度指标识别潜力产品
 *
 * @module lib/v4.0/analysis/DarkHorseDetector
 */

import type {
  PeriodProductData,
  DiffData,
  DarkHorseCriteria,
  DarkHorseResult,
} from '@/types/dual-period';

/**
 * 默认黑马识别标准
 */
export const DEFAULT_DARK_HORSE_CRITERIA: DarkHorseCriteria = {
  minGrowthRate: 50,        // 最小增长率 50%
  minRankChange: 10,        // 最小排名变化 10位
  minOpportunityScore: 70,  // 最小机会分数 70
  referenceRankRange: [11, 100], // 参考期排名范围
  maxCurrentRank: 50,       // 本期最大排名
};

/**
 * 黑马识别器
 *
 * 核心功能：
 * 1. 基于多维度指标识别黑马产品
 * 2. 计算置信度
 * 3. 生成识别理由
 * 4. 批量检测
 *
 * 识别标准（满足3项及以上）：
 * 1. 销量增长率 ≥ 50%
 * 2. 排名上升 ≥ 10位
 * 3. 机会分数 ≥ 70
 * 4. 参考期曾上榜但非头部（#11-#100）
 * 5. 本期进入头部（前50）
 */
export class DarkHorseDetector {
  /**
   * 识别标准配置
   */
  private static criteria: DarkHorseCriteria = DEFAULT_DARK_HORSE_CRITERIA;

  /**
   * 设置识别标准
   */
  static setCriteria(criteria: Partial<DarkHorseCriteria>): void {
    this.criteria = { ...this.criteria, ...criteria };
  }

  /**
   * 获取当前识别标准
   */
  static getCriteria(): DarkHorseCriteria {
    return { ...this.criteria };
  }

  /**
   * 检测单个产品是否为黑马
   *
   * @param current - 本期数据
   * @param diff - 差异数据
   * @param criteria - 自定义识别标准
   * @returns 黑马识别结果
   *
   * @example
   * ```typescript
   * const result = DarkHorseDetector.detect(current, diff);
   * if (result.isDarkHorse) {
   *   console.log(`发现黑马：${result.confidence}% 置信度`);
   *   console.log(result.reasons); // ['销量增长 120%', '排名上升 33位']
   * }
   * ```
   */
  static detect(
    current: PeriodProductData,
    diff: DiffData,
    criteria?: Partial<DarkHorseCriteria>
  ): DarkHorseResult {
    const config = { ...this.criteria, ...criteria };

    // 初始化结果
    const result: DarkHorseResult = {
      isDarkHorse: false,
      confidence: 0,
      reasons: [],
      score: 0,
      conditionsMet: 0,
      totalConditions: 5,
    };

    // 新品特殊处理
    if (diff.isNewEntry) {
      return this.detectNewProduct(current, config);
    }

    // 需要参考期数据
    if (diff.referenceRank == null || diff.referenceSales == null) {
      return result;
    }

    // 评估各项条件
    const conditions = this.evaluateConditions(current, diff, config);

    // 统计满足的条件
    result.conditionsMet = conditions.filter((c) => c.met).length;
    result.reasons = conditions.filter((c) => c.met).map((c) => c.reason);
    result.score = conditions.reduce((sum, c) => sum + c.score, 0);

    // 判断是否为黑马（满足3项及以上）
    if (result.conditionsMet >= 3) {
      result.isDarkHorse = true;
      result.confidence = this.calculateConfidence(
        result.conditionsMet,
        result.score,
        conditions
      );
    }

    return result;
  }

  /**
   * 批量检测黑马产品
   *
   * @param products - 产品列表
   * @param diffs - 差异数据映射
   * @param criteria - 自定义识别标准
   * @returns 黑马产品列表（按置信度排序）
   */
  static detectBatch(
    products: PeriodProductData[],
    diffs: Map<string, DiffData>,
    criteria?: Partial<DarkHorseCriteria>
  ): Array<{
    product: PeriodProductData;
    result: DarkHorseResult;
  }> {
    const results: Array<{
      product: PeriodProductData;
      result: DarkHorseResult;
    }> = [];

    for (const product of products) {
      const diff = diffs.get(product.productId);
      if (!diff) continue;

      const result = this.detect(product, diff, criteria);
      if (result.isDarkHorse) {
        results.push({ product, result });
      }
    }

    // 按置信度降序排序
    return results.sort((a, b) => b.result.confidence - a.result.confidence);
  }

  /**
   * 新品检测逻辑
   */
  private static detectNewProduct(
    current: PeriodProductData,
    config: DarkHorseCriteria
  ): DarkHorseResult {
    const result: DarkHorseResult = {
      isDarkHorse: false,
      confidence: 0,
      reasons: [],
      score: 0,
      conditionsMet: 0,
      totalConditions: 2,
    };

    // 条件1：本期进入头部
    if (current.rankTotal != null && current.rankTotal <= config.maxCurrentRank) {
      result.conditionsMet++;
      result.score += 50;
      result.reasons.push(`本期排名 #${current.rankTotal}（头部区间）`);
    }

    // 条件2：机会分数达标
    if (
      current.scoreGrowthPotential != null &&
      current.scoreGrowthPotential >= config.minOpportunityScore
    ) {
      result.conditionsMet++;
      result.score += 50;
      result.reasons.push(`机会分数 ${current.scoreGrowthPotential.toFixed(1)}`);
    }

    // 新品满足2项即认为是黑马
    if (result.conditionsMet >= 2) {
      result.isDarkHorse = true;
      result.confidence = Math.min(
        60 + (current.scoreGrowthPotential ?? 0) - config.minOpportunityScore,
        95
      );
    }

    return result;
  }

  /**
   * 评估各项条件
   */
  private static evaluateConditions(
    current: PeriodProductData,
    diff: DiffData,
    config: DarkHorseCriteria
  ): Array<{
    name: string;
    met: boolean;
    reason: string;
    score: number;
  }> {
    const conditions: Array<{
      name: string;
      met: boolean;
      reason: string;
      score: number;
    }> = [];

    // 条件1：销量增长率达标
    const growthRate = diff.growthRate ?? 0;
    const growthMet = growthRate >= config.minGrowthRate;
    conditions.push({
      name: 'growthRate',
      met: growthMet,
      reason: `销量增长 ${growthRate.toFixed(1)}%`,
      score: growthMet ? 25 : 0,
    });

    // 条件2：排名上升达标
    const rankChange = diff.rankChange ?? 0;
    const rankMet = rankChange >= config.minRankChange;
    conditions.push({
      name: 'rankChange',
      met: rankMet,
      reason: `排名上升 ${rankChange} 位`,
      score: rankMet ? 25 : 0,
    });

    // 条件3：机会分数达标
    const opportunityScore = current.scoreGrowthPotential ?? 0;
    const opportunityMet = opportunityScore >= config.minOpportunityScore;
    conditions.push({
      name: 'opportunityScore',
      met: opportunityMet,
      reason: `机会分数 ${opportunityScore.toFixed(1)}`,
      score: opportunityMet ? 20 : 0,
    });

    // 条件4：参考期曾上榜但非头部
    const referenceRank = diff.referenceRank ?? 999;
    const [minRank, maxRank] = config.referenceRankRange;
    const rangeMet = referenceRank >= minRank && referenceRank <= maxRank;
    conditions.push({
      name: 'referenceRankRange',
      met: rangeMet,
      reason: `参考期排名 #${referenceRank}（潜力区间）`,
      score: rangeMet ? 15 : 0,
    });

    // 条件5：本期进入头部
    const currentRank = current.rankTotal ?? 999;
    const headMet = currentRank <= config.maxCurrentRank;
    conditions.push({
      name: 'currentHead',
      met: headMet,
      reason: `本期排名 #${currentRank}（头部区间）`,
      score: headMet ? 15 : 0,
    });

    return conditions;
  }

  /**
   * 计算置信度
   */
  private static calculateConfidence(
    conditionsMet: number,
    score: number,
    conditions: Array<{ met: boolean; name: string }>
  ): number {
    // 基础置信度：满足3项=60%，每多1项+10%
    const baseConfidence = 60 + (conditionsMet - 3) * 10;

    // 额外分数奖励
    const bonus = Math.max(0, (score - 60) / 4);

    // 关键条件加权（增长率+排名变化）
    const keyConditions = conditions.filter(
      (c) => (c.name === 'growthRate' || c.name === 'rankChange') && c.met
    ).length;
    const keyBonus = keyConditions * 5;

    return Math.min(Math.round(baseConfidence + bonus + keyBonus), 100);
  }

  /**
   * 快速检测（仅检查是否满足基本条件）
   *
   * @param current - 本期数据
   * @param diff - 差异数据
   * @returns 是否可能是黑马
   */
  static quickCheck(
    current: PeriodProductData,
    diff: DiffData
  ): boolean {
    // 新品快速检测
    if (diff.isNewEntry) {
      return (
        (current.rankTotal ?? 999) <= this.criteria.maxCurrentRank &&
        (current.scoreGrowthPotential ?? 0) >= this.criteria.minOpportunityScore
      );
    }

    // 常规产品快速检测（检查最关键的2项）
    const growthOk = (diff.growthRate ?? 0) >= this.criteria.minGrowthRate;
    const rankOk = (diff.rankChange ?? 0) >= this.criteria.minRankChange;

    return growthOk && rankOk;
  }

  /**
   * 获取黑马等级
   *
   * @param confidence - 置信度
   * @returns 等级信息
   */
  static getLevel(confidence: number): {
    level: 'super' | 'high' | 'medium' | 'low';
    label: string;
    color: string;
  } {
    if (confidence >= 90) {
      return { level: 'super', label: '超级黑马', color: '#DC2626' };
    }
    if (confidence >= 75) {
      return { level: 'high', label: '高潜黑马', color: '#EA580C' };
    }
    if (confidence >= 60) {
      return { level: 'medium', label: '潜力黑马', color: '#D97706' };
    }
    return { level: 'low', label: '观察对象', color: '#F59E0B' };
  }

  /**
   * 生成黑马报告
   *
   * @param darkHorses - 黑马产品列表
   * @returns 报告文本
   */
  static generateReport(
    darkHorses: Array<{
      product: PeriodProductData;
      result: DarkHorseResult;
    }>
  ): string {
    if (darkHorses.length === 0) {
      return '本期未发现黑马产品。';
    }

    const lines: string[] = [
      `## 黑马产品报告`,
      ``,
      `共发现 **${darkHorses.length}** 个黑马产品：`,
      ``,
    ];

    const levelGroups = {
      super: darkHorses.filter((d) => d.result.confidence >= 90),
      high: darkHorses.filter(
        (d) => d.result.confidence >= 75 && d.result.confidence < 90
      ),
      medium: darkHorses.filter(
        (d) => d.result.confidence >= 60 && d.result.confidence < 75
      ),
    };

    if (levelGroups.super.length > 0) {
      lines.push(`### 🚀 超级黑马 (${levelGroups.super.length})`);
      levelGroups.super.forEach((d) => {
        lines.push(
          `- ${d.result.confidence}% - ${d.result.reasons.join('，')}`
        );
      });
      lines.push('');
    }

    if (levelGroups.high.length > 0) {
      lines.push(`### 🐎 高潜黑马 (${levelGroups.high.length})`);
      levelGroups.high.forEach((d) => {
        lines.push(
          `- ${d.result.confidence}% - ${d.result.reasons.join('，')}`
        );
      });
      lines.push('');
    }

    if (levelGroups.medium.length > 0) {
      lines.push(`### 👀 潜力黑马 (${levelGroups.medium.length})`);
      levelGroups.medium.forEach((d) => {
        lines.push(
          `- ${d.result.confidence}% - ${d.result.reasons.join('，')}`
        );
      });
      lines.push('');
    }

    return lines.join('\n');
  }
}

// 导出默认实例
export default DarkHorseDetector;

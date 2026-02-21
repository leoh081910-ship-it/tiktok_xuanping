/**
 * 趋势分析引擎
 * 分析产品历史趋势，计算动量，预测未来表现
 *
 * @module lib/v4.0/analysis/TrendAnalyzer
 */

import type {
  PeriodProductData,
  TrendAnalysis,
  TrendDirection,
} from '@/types/dual-period';

/**
 * 历史数据点
 */
interface HistoryPoint {
  /** 周期序号（用于线性回归） */
  weekNum: number;
  /** 排名 */
  rank: number;
  /** 销量 */
  sales: number;
  /** GMV */
  gmv: number;
  /** 综合评分 */
  score: number;
  /** 日期 */
  date: string;
}

/**
 * 线性回归结果
 */
interface LinearRegressionResult {
  /** 斜率 */
  slope: number;
  /** 截距 */
  intercept: number;
  /** R² 决定系数 */
  rSquared: number;
}

/**
 * 趋势分析器
 *
 * 核心功能：
 * 1. 排名趋势分析（线性回归）
 * 2. 销量趋势分析（增长率、波动率）
 * 3. 动量计算（近期变化加权）
 * 4. 趋势预测（下期排名、销量）
 */
export class TrendAnalyzer {
  /**
   * 分析产品历史趋势
   *
   * @param historicalData - 历史数据（按时间顺序）
   * @returns 趋势分析结果
   *
   * @example
   * ```typescript
   * const analysis = TrendAnalyzer.analyze(historicalData);
   * console.log(analysis.direction); // 'rising'
   * console.log(analysis.predictedNextRank); // 15
   * ```
   */
  static analyze(historicalData: PeriodProductData[]): TrendAnalysis {
    // 数据不足
    if (historicalData.length < 2) {
      return this.createInsufficientDataResult(historicalData.length);
    }

    // 准备历史数据点
    const points = this.prepareHistoryPoints(historicalData);

    // 计算各项指标
    const rankTrend = this.analyzeRankTrend(points);
    const salesTrend = this.analyzeSalesTrend(points);
    const momentum = this.calculateMomentum(points);
    const consistency = this.calculateConsistency(points);

    // 确定趋势方向
    const direction = this.determineDirection(
      rankTrend.slope,
      salesTrend.growthRate,
      consistency
    );

    // 计算趋势强度
    const strength = this.calculateStrength(
      rankTrend.slope,
      salesTrend.growthRate,
      rankTrend.rSquared
    );

    // 预测下期
    const prediction = this.predictNext(points, rankTrend, salesTrend);

    // 计算置信度
    const confidence = this.calculateConfidence(
      historicalData.length,
      rankTrend.rSquared
    );

    return {
      direction,
      strength,
      momentum,
      consistency,
      avgRank: rankTrend.avgRank,
      rankSlope: rankTrend.slope,
      avgSales: salesTrend.avgSales,
      salesGrowthRate: salesTrend.growthRate,
      predictedNextRank: prediction.rank,
      predictedNextSales: prediction.sales,
      confidence,
      dataPoints: historicalData.length,
    };
  }

  /**
   * 预测下期表现
   *
   * @param historicalData - 历史数据
   * @returns 预测结果
   */
  static predictNext(
    historicalData: PeriodProductData[]
  ): {
    rank: number;
    sales: number;
    confidence: number;
  } {
    const analysis = this.analyze(historicalData);

    return {
      rank: analysis.predictedNextRank ?? analysis.avgRank,
      sales: analysis.predictedNextSales ?? analysis.avgSales,
      confidence: analysis.confidence,
    };
  }

  /**
   * 准备历史数据点
   */
  private static prepareHistoryPoints(
    data: PeriodProductData[]
  ): HistoryPoint[] {
    return data.map((item, index) => ({
      weekNum: index + 1,
      rank: item.rankTotal ?? 999,
      sales: item.sales ?? 0,
      gmv: item.gmv ?? 0,
      score: item.scoreTotal ?? 0,
      date: item.createdAt,
    }));
  }

  /**
   * 分析排名趋势
   */
  private static analyzeRankTrend(points: HistoryPoint[]): {
    slope: number;
    avgRank: number;
    rSquared: number;
  } {
    const regression = this.linearRegression(
      points.map((p) => p.weekNum),
      points.map((p) => p.rank)
    );

    const avgRank =
      points.reduce((sum, p) => sum + p.rank, 0) / points.length;

    return {
      slope: regression.slope,
      avgRank,
      rSquared: regression.rSquared,
    };
  }

  /**
   * 分析销量趋势
   */
  private static analyzeSalesTrend(points: HistoryPoint[]): {
    growthRate: number;
    avgSales: number;
    volatility: number;
  } {
    const sales = points.map((p) => p.sales);
    const avgSales = sales.reduce((sum, s) => sum + s, 0) / sales.length;

    // 计算平均增长率
    let growthRate = 0;
    if (sales.length > 1 && sales[0] > 0) {
      const totalGrowth =
        ((sales[sales.length - 1] - sales[0]) / sales[0]) * 100;
      growthRate = totalGrowth / (sales.length - 1);
    }

    // 计算波动率（标准差/平均值）
    const variance =
      sales.reduce((sum, s) => sum + Math.pow(s - avgSales, 2), 0) /
      sales.length;
    const stdDev = Math.sqrt(variance);
    const volatility = avgSales > 0 ? (stdDev / avgSales) * 100 : 0;

    return {
      growthRate: Math.round(growthRate * 100) / 100,
      avgSales: Math.round(avgSales),
      volatility: Math.round(volatility * 100) / 100,
    };
  }

  /**
   * 计算动量（近期变化加权）
   *
   * 动量计算逻辑：
   * - 最近1期权重：50%
   * - 最近2期权重：30%
   * - 最近3期权重：20%
   */
  private static calculateMomentum(points: HistoryPoint[]): number {
    if (points.length < 2) return 0;

    const recent = points.slice(-3);
    let momentum = 0;

    // 最近一期变化（权重50%）
    if (recent.length >= 2) {
      const lastChange =
        ((recent[recent.length - 1].sales - recent[recent.length - 2].sales) /
          Math.max(recent[recent.length - 2].sales, 1)) *
        100;
      momentum += lastChange * 0.5;
    }

    // 前两期变化（权重30%）
    if (recent.length >= 3) {
      const prevChange =
        ((recent[recent.length - 2].sales - recent[recent.length - 3].sales) /
          Math.max(recent[recent.length - 3].sales, 1)) *
        100;
      momentum += prevChange * 0.3;
    }

    // 三期平均变化（权重20%）
    if (recent.length >= 3) {
      const avgChange =
        ((recent[recent.length - 1].sales - recent[0].sales) /
          Math.max(recent[0].sales, 1)) *
        100;
      momentum += avgChange * 0.2;
    }

    // 限制在 -100 到 100 范围内
    return Math.max(-100, Math.min(100, Math.round(momentum)));
  }

  /**
   * 计算一致性（趋势稳定性）
   *
   * 一致性越高，趋势越稳定
   */
  private static calculateConsistency(points: HistoryPoint[]): number {
    if (points.length < 3) return 50;

    // 计算排名变化方向的一致性
    let consistentChanges = 0;
    let totalChanges = 0;

    for (let i = 2; i < points.length; i++) {
      const prevChange = points[i - 1].rank - points[i - 2].rank;
      const currChange = points[i].rank - points[i - 1].rank;

      // 变化方向相同（都是上升或都是下降）
      if (prevChange * currChange > 0) {
        consistentChanges++;
      }
      totalChanges++;
    }

    return totalChanges > 0
      ? Math.round((consistentChanges / totalChanges) * 100)
      : 50;
  }

  /**
   * 确定趋势方向
   */
  private static determineDirection(
    rankSlope: number,
    salesGrowthRate: number,
    consistency: number
  ): TrendDirection {
    // 排名斜率为负表示排名上升（数值变小）
    const isRising = rankSlope < -2 || salesGrowthRate > 20;
    const isFalling = rankSlope > 2 || salesGrowthRate < -10;
    const isVolatile = consistency < 40;

    if (isVolatile) return 'volatile';
    if (isRising) return 'rising';
    if (isFalling) return 'falling';
    return 'stable';
  }

  /**
   * 计算趋势强度
   */
  private static calculateStrength(
    rankSlope: number,
    salesGrowthRate: number,
    rSquared: number
  ): number {
    // 排名变化强度
    const rankStrength = Math.min(Math.abs(rankSlope) * 10, 50);

    // 销量增长强度
    const salesStrength = Math.min(Math.abs(salesGrowthRate) * 0.5, 30);

    // 拟合优度贡献
    const fitStrength = rSquared * 20;

    const strength = rankStrength + salesStrength + fitStrength;
    return Math.round(Math.min(strength, 100));
  }

  /**
   * 预测下期表现
   */
  private static predictNext(
    points: HistoryPoint[],
    rankTrend: { slope: number; avgRank: number; rSquared: number },
    salesTrend: { growthRate: number; avgSales: number }
  ): { rank: number; sales: number } {
    const nextWeekNum = points.length + 1;

    // 使用线性回归预测排名
    const predictedRank = Math.max(
      1,
      Math.round(rankTrend.slope * nextWeekNum + rankTrend.avgRank)
    );

    // 使用增长率预测销量
    const growthFactor = 1 + salesTrend.growthRate / 100;
    const predictedSales = Math.round(salesTrend.avgSales * growthFactor);

    return {
      rank: predictedRank,
      sales: predictedSales,
    };
  }

  /**
   * 计算置信度
   */
  private static calculateConfidence(
    dataPoints: number,
    rSquared: number
  ): number {
    // 数据点数量贡献（最多8个数据点达到100%）
    const dataConfidence = Math.min(dataPoints / 8, 1) * 60;

    // 拟合优度贡献
    const fitConfidence = rSquared * 40;

    return Math.round(dataConfidence + fitConfidence);
  }

  /**
   * 线性回归计算
   *
   * 使用最小二乘法计算最佳拟合直线
   *
   * @param x - X轴数据（周期序号）
   * @param y - Y轴数据（排名或销量）
   * @returns 回归结果
   */
  static linearRegression(x: number[], y: number[]): LinearRegressionResult {
    const n = x.length;

    if (n < 2) {
      return { slope: 0, intercept: y[0] ?? 0, rSquared: 0 };
    }

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // 计算 R²
    const ssTot = sumYY - sumY * sumY / n;
    const ssRes = y.reduce(
      (sum, yi, i) => sum + Math.pow(yi - (slope * x[i] + intercept), 2),
      0
    );
    const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 0;

    return {
      slope: Math.round(slope * 10000) / 10000,
      intercept: Math.round(intercept * 100) / 100,
      rSquared: Math.round(rSquared * 100) / 100,
    };
  }

  /**
   * 创建数据不足的结果
   */
  private static createInsufficientDataResult(
    dataPoints: number
  ): TrendAnalysis {
    return {
      direction: 'stable',
      strength: 0,
      momentum: 0,
      consistency: 0,
      avgRank: 0,
      rankSlope: 0,
      avgSales: 0,
      salesGrowthRate: 0,
      confidence: 0,
      dataPoints,
    };
  }

  /**
   * 获取趋势方向标签
   */
  static getDirectionLabel(direction: TrendDirection): string {
    const labels: Record<TrendDirection, string> = {
      rising: '上升趋势',
      falling: '下降趋势',
      stable: '保持稳定',
      volatile: '波动较大',
    };
    return labels[direction];
  }

  /**
   * 获取趋势方向颜色
   */
  static getDirectionColor(direction: TrendDirection): string {
    const colors: Record<TrendDirection, string> = {
      rising: '#10B981', // 绿色
      falling: '#EF4444', // 红色
      stable: '#6B7280', // 灰色
      volatile: '#F59E0B', // 橙色
    };
    return colors[direction];
  }
}

// 导出默认实例
export default TrendAnalyzer;

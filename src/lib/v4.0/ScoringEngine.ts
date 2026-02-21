/**
 * 评分引擎
 * Score阶段：八维度评分、商机分层（基于MultiRankAggregator的Plan C架构）
 */

import type { CleanedProduct } from './DataCleaningEngine';
import type { AggregatedProduct, ProductScores, OpportunityLayer } from './MultiRankAggregator';
import { MultiRankAggregator } from './MultiRankAggregator';

/**
 * 八维度评分结果
 */
export interface ProductScores {
  productId: string;

  // 八维度评分（0-100）
  socialBuzz: number;        // 社交爆火 (25%)
  priceArbitrage: number;    // 价差套利 (20%)
  marketValidation: number;  // 市场验证 (15%)
  visualTrendMatch: number;  // 视觉趋势 (10%)
  videoEngagement: number;   // 视频互动 (10%)
  priceCompetitiveness: number; // 价格竞争力 (10%)
  growthPotential: number;   // 增长潜力 (5%)
  reviewQuality: number;     // 评价质量 (5%)

  // 综合评分
  totalScore: number;
}

/**
 * 三维流量融合结果
 */
export interface ThreeDimFusionResult {
  productId: string;
  totalSales: number;

  // 三个维度
  videoSales: number;        // 视频带货销量
  cardSales: number;         // 商品卡销量
  liveSales: number;         // 直播带货销量（推算）

  // 占比
  videoRatio: number;        // 视频占比 %
  cardRatio: number;         // 商品卡占比 %
  liveRatio: number;         // 直播占比 %
}

/**
 * 商机类型
 */
export type OpportunityType =
  | 'dark_horse'       // 黑马：高增长、低竞争
  | 'blue_ocean'       // 蓝海：低竞争、高评分
  | 'red_ocean'        // 红海：高销量、高竞争
  | 'live_driven';     // 直播驱动：高直播占比

/**
 * 商机分层结果
 */
export interface OpportunityLayer {
  productId: string;
  opportunityType: OpportunityType;
  confidence: number;        // 置信度 (0-100)
  actionItems: string[];     // 行动建议
  reasoning: string;         // 推理依据
}

/**
 * 差异对比数据
 * 用于双周期对照分析
 */
export interface DiffData {
  // 新品判定
  isNewEntry: boolean;  // 是否为新品（本期有，参考期无）
  
  // 增长率数据
  growthRate: number | null;  // 销量增长率 (%)
  rankChange: number | null;  // 排名变化（正数=上升，负数=下降）
  
  // 素材更替
  newAssets: string[];  // 新增的视频链接（本期有，参考期无）
  replacedAssets: boolean;  // 是否有素材更替
  
  // 参考期数据（用于对比展示）
  referenceRank: number | null;
  referenceSales: number | null;

  // ✅ 新增：关键词榜单双周期对比数据
  keywordSearchVolumeChange?: number | null;  // 搜索量变化（本期 - 参考期）
  keywordCompetitionChange?: number | null;   // 竞争度变化
  keywordOpportunityScoreChange?: number | null; // 机会分数变化
  referenceKeywordSearchVolume?: number | null;  // 参考期搜索量
  referenceKeywordCompetition?: number | null;   // 参考期竞争度
}

/**
 * 评分后的产品数据（基于MultiRankAggregator的AggregatedProduct）
 * ✅ 新增：支持差异对比数据
 */
export interface ScoredProduct extends AggregatedProduct {
  scores: ProductScores;
  opportunityLayer: OpportunityLayer;
  diffData?: DiffData;  // 差异对比数据（如果有参考期）
}

/**
 * 评分引擎类
 */
export class ScoringEngine {
  /**
   * 计算八维度评分
   */
  static calculateScores(product: CleanedProduct): ProductScores {
    const productId = product.id;

    // 🔍 调试：打印原始产品数据
    console.log('[Test ScoringEngine] Product data:', {
      id: productId,
      title: (product as any).title,
      rating: product.rating,
      reviewCount: product.reviewCount,
      totalRank: (product as any).totalRank,
      price: (product as any).price,
      totalSales: (product as any).totalSales,
      totalGMV: (product as any).totalGMV,
      salesVolume: product.salesVolume,
    });

    // 1. 社交爆火 (25%)
    const socialBuzz = this.calculateSocialBuzz(product);

    // 2. 价差套利 (20%)
    const priceArbitrage = this.calculatePriceArbitrage(product);

    // 3. 市场验证 (15%)
    const marketValidation = this.calculateMarketValidation(product);

    // 4. 视觉趋势 (10%)
    const visualTrendMatch = this.calculateVisualTrendMatch(product);

    // 5. 视频互动 (10%)
    const videoEngagement = this.calculateVideoEngagement(product);

    // 6. 价格竞争力 (10%)
    const priceCompetitiveness = this.calculatePriceCompetitiveness(product);

    // 7. 增长潜力 (5%)
    const growthPotential = this.calculateGrowthPotential(product);

    // 8. 评价质量 (5%)
    const reviewQuality = this.calculateReviewQuality(product);

    // 综合评分
    const totalScore =
      socialBuzz * 0.25 +
      priceArbitrage * 0.20 +
      marketValidation * 0.15 +
      visualTrendMatch * 0.10 +
      videoEngagement * 0.10 +
      priceCompetitiveness * 0.10 +
      growthPotential * 0.05 +
      reviewQuality * 0.05;

    return {
      productId,
      socialBuzz,
      priceArbitrage,
      marketValidation,
      visualTrendMatch,
      videoEngagement,
      priceCompetitiveness,
      growthPotential,
      reviewQuality,
      totalScore,
    };
  }

  /**
   * 1. 社交爆火 (25%)
   * 基于评分、评价数、排名
   */
  private static calculateSocialBuzz(product: AggregatedProduct): number {
    const { rating, reviewCount, totalRank } = product;

    // 评分归一化 (0-5 → 0-100)
    const ratingScore = (rating || 0) / 5 * 50; // 50分（提高权重）

    // 评价数归一化 (假设1000条评价为满分)
    const reviewScore = Math.min(((reviewCount || 0) / 1000) * 50, 50); // 最多50分

    // 排名归一化 (排名越低分数越高) - 如果没有排名，基于评分和评价数计算
    let rankScore = 0;
    if (totalRank) {
      rankScore = Math.max(0, 100 - (totalRank / 100));
    } else if (rating || reviewCount) {
      // 没有排名但有评分或评价数时，给基础分
      rankScore = 30; // 基础分
    }

    return Math.min(100, ratingScore + reviewScore + rankScore);
  }

  /**
   * 2. 价差套利 (20%)
   * 基于价格区间分析
   */
  private static calculatePriceArbitrage(product: AggregatedProduct): number {
    const { price } = product;

    if (!price) return 0;

    // 价格中值（CNY）
    const medianPrice = price.cny;

    // 价格越低，套利空间越大
    // 假设1000CNY为满分起点
    const score = Math.max(0, 100 - (medianPrice / 100));

    return score;
  }

  /**
   * 3. 市场验证 (15%)
   * 基于销量、GMV、排名
   */
  private static calculateMarketValidation(product: AggregatedProduct): number {
    const { totalSales, totalGMV, totalRank } = product;

    // 销量归一化
    const salesScore = Math.min(((totalSales || 0) / 10000) * 60, 60); // 最多60分（提高权重）

    // GMV归一化
    const gmvScore = Math.min(((totalGMV || 0) / 100000) * 40, 40); // 最多40分

    // 排名归一化 - 如果没有排名，基于销量和GMV给基础分
    let rankScore = 0;
    if (totalRank) {
      rankScore = Math.max(0, 100 - (totalRank / 100));
    } else if (totalSales || totalGMV) {
      // 没有排名但有销量或GMV时，给基础分
      rankScore = 20;
    }

    return Math.min(100, salesScore + gmvScore + rankScore);
  }

  /**
   * 4. 视觉趋势 (10%)
   * 基于图片、视频数量
   * 改进：不仅考虑视频榜排名，还考虑视频链接数量
   */
  private static calculateVisualTrendMatch(product: AggregatedProduct): number {
    const { channelPerformance, videoLinks, imageUrl } = product;

    // 基础分：视频榜排名得分
    let score = channelPerformance.videoScore;

    // 如果有视频链接，给予额外加分
    if (videoLinks && videoLinks.length > 0) {
      // 每个视频链接加 10 分，最多 50 分
      const videoBonus = Math.min(videoLinks.length * 10, 50);
      score = Math.max(score, videoBonus); // 取排名分或视频链接分的较高值
    }

    // 如果有图片，给予基础分
    if (imageUrl) {
      score = Math.max(score, 20); // 至少有图片给 20 分
    }

    return Math.min(100, score);
  }

  /**
   * 5. 视频互动 (10%)
   * 基于视频资产数量
   * 改进：不仅考虑视频榜排名，还考虑视频链接数量和质量
   */
  private static calculateVideoEngagement(product: AggregatedProduct): number {
    const { channelPerformance, videoLinks } = product;

    // 基础分：视频榜排名得分
    let score = channelPerformance.videoScore;

    // 如果有视频链接，根据数量计算得分
    if (videoLinks && videoLinks.length > 0) {
      // 1-2 个视频：30 分
      // 3-4 个视频：50 分
      // 5+ 个视频：70 分
      let videoScore = 0;
      if (videoLinks.length >= 5) videoScore = 70;
      else if (videoLinks.length >= 3) videoScore = 50;
      else if (videoLinks.length >= 1) videoScore = 30;

      // 取排名分和视频链接分的较高值，再加少量链接数奖励
      score = Math.max(score, videoScore) + Math.min(videoLinks.length * 2, 10);
    }

    return Math.min(100, score);
  }

  /**
   * 6. 价格竞争力 (10%)
   * 基于价格对比
   */
  private static calculatePriceCompetitiveness(product: AggregatedProduct): number {
    const { price } = product;

    if (!price) return 0;

    // 价格越低，竞争力越强
    const medianPrice = price.cny;

    if (medianPrice < 100) return 100; // 100CNY以下满分
    if (medianPrice < 500) return 80;
    if (medianPrice < 1000) return 60;
    if (medianPrice < 5000) return 40;
    return 20; // 5000CNY以上最低分
  }

  /**
   * 7. 增长潜力 (5%)
   * 基于增长率
   * 注意：AggregatedProduct没有growthRate字段，这里使用排名变化作为替代指标
   */
  private static calculateGrowthPotential(product: AggregatedProduct): number {
    const { totalRank, newRank } = product;

    // 如果是新品（新品榜有排名），给予高分
    if (newRank && newRank <= 100) {
      return 90; // 新品高分
    }

    // 如果总榜排名靠前，给予一定分数
    if (totalRank && totalRank <= 100) {
      return 70;
    }

    // 默认分数
    return 50;
  }

  /**
   * 8. 评价质量 (5%)
   * 基于评分分布
   * 改进：即使没有评价数，也根据评分给予基础分
   */
  private static calculateReviewQuality(product: AggregatedProduct): number {
    const { rating, reviewCount } = product;

    // 如果没有评分数据，返回基础分
    if (!rating && !reviewCount) {
      return 50; // 基础分
    }

    // 评分权重（满分5分）
    const ratingScore = ((rating || 0) / 5) * 70; // 70分

    // 评价数权重
    let reviewScore = 0;
    if (reviewCount && reviewCount > 100) reviewScore = 30;      // 100+ 评价：30分
    else if (reviewCount && reviewCount > 50) reviewScore = 25;  // 50+ 评价：25分
    else if (reviewCount && reviewCount > 10) reviewScore = 20;  // 10+ 评价：20分
    else if (reviewCount && reviewCount > 0) reviewScore = 10;   // 有评价：10分
    else reviewScore = 15; // 无评价数但有评分：15分

    return Math.min(100, ratingScore + reviewScore);
  }

  /**
   * 计算三维流量融合
   */
  static calculateThreeDimFusion(
    product: CleanedProduct,
    videoData?: CleanedProduct[],
    cardData?: CleanedProduct[],
    liveData?: CleanedProduct[]
  ): ThreeDimFusionResult {
    const { salesVolume, sourceType } = product;
    const productId = product.id;

    // 如果是视频榜数据
    if (sourceType === 'video') {
      return {
        productId,
        totalSales: salesVolume,
        videoSales: salesVolume, // 100%视频带货
        cardSales: 0,
        liveSales: 0,
        videoRatio: 100,
        cardRatio: 0,
        liveRatio: 0,
      };
    }

    // 如果是商品卡榜数据
    if (sourceType === 'card') {
      return {
        productId,
        totalSales: salesVolume,
        videoSales: 0,
        cardSales: salesVolume, // 100%商品卡带货
        liveSales: 0,
        videoRatio: 0,
        cardRatio: 100,
        liveRatio: 0,
      };
    }

    // 如果是直播榜数据
    if (sourceType === 'live') {
      return {
        productId,
        totalSales: salesVolume,
        videoSales: 0,
        cardSales: 0,
        liveSales: salesVolume, // 100%直播带货
        videoRatio: 0,
        cardRatio: 0,
        liveRatio: 100,
      };
    }

    // 如果是总榜数据，需要推算各渠道占比
    // TODO: 实际实现时需要从视频榜、商品卡榜、直播榜数据推算
    // 现在返回默认值
    return {
      productId,
      totalSales: salesVolume,
      videoSales: Math.floor(salesVolume * 0.6), // 假设60%视频
      cardSales: Math.floor(salesVolume * 0.3), // 假设30%商品卡
      liveSales: Math.floor(salesVolume * 0.1), // 假设10%直播
      videoRatio: 60,
      cardRatio: 30,
      liveRatio: 10,
    };
  }

  /**
   * 计算商机分层
   */
  static calculateOpportunityLayer(
    product: CleanedProduct,
    scores: ProductScores,
    threeDimFusion: ThreeDimFusionResult
  ): OpportunityLayer {
    const productId = product.id;

    // 识别商机类型
    const opportunityType = this.detectOpportunityType(product, scores, threeDimFusion);

    // 计算置信度
    const confidence = this.calculateConfidence(product, scores, opportunityType);

    // 生成行动建议
    const actionItems = this.generateActionItems(opportunityType, scores, threeDimFusion);

    // 生成推理依据
    const reasoning = this.generateReasoning(product, scores, threeDimFusion, opportunityType);

    return {
      productId,
      opportunityType,
      confidence,
      actionItems,
      reasoning,
    };
  }

  /**
   * 检测商机类型
   */
  private static detectOpportunityType(
    product: CleanedProduct,
    scores: ProductScores,
    threeDimFusion: ThreeDimFusionResult
  ): OpportunityType {
    // 优先级1: 直播驱动
    if (threeDimFusion.liveRatio >= 50) {
      return 'live_driven';
    }

    // 优先级2: 黑马（高增长 + 低竞争）
    if (scores.growthPotential >= 70 && scores.priceCompetitiveness >= 60) {
      return 'dark_horse';
    }

    // 优先级3: 蓝海（低竞争 + 高评分）
    if (scores.priceCompetitiveness >= 70 && scores.totalScore >= 70) {
      return 'blue_ocean';
    }

    // 默认: 红海（高销量 + 高竞争）
    return 'red_ocean';
  }

  /**
   * 计算置信度
   */
  private static calculateConfidence(
    product: CleanedProduct,
    scores: ProductScores,
    opportunityType: OpportunityType
  ): number {
    // 基于评分总和计算置信度
    // 评分越高，置信度越高
    return Math.min(100, scores.totalScore);
  }

  /**
   * 生成行动建议
   */
  private static generateActionItems(
    opportunityType: OpportunityType,
    scores: ProductScores,
    threeDimFusion: ThreeDimFusionResult
  ): string[] {
    const actions: string[] = [];

    switch (opportunityType) {
      case 'live_driven':
        actions.push('BD达人合作，不要自己播');
        actions.push('提供优惠佣金');
        actions.push('准备直播素材包');
        break;

      case 'dark_horse':
        actions.push('快速跟进，推出类似产品');
        actions.push('优化价格，突出差异化');
        actions.push('加大内容营销投入');
        break;

      case 'blue_ocean':
        actions.push('深入研究市场需求');
        actions.push('打造独特卖点');
        actions.push('建立品牌认知');
        break;

      case 'red_ocean':
        actions.push('寻找细分市场');
        actions.push('优化产品组合');
        actions.push('提升服务质量');
        break;
    }

    return actions;
  }

  /**
   * 生成推理依据
   */
  private static generateReasoning(
    product: CleanedProduct,
    scores: ProductScores,
    threeDimFusion: ThreeDimFusionResult,
    opportunityType: OpportunityType
  ): string {
    const reasons: string[] = [];

    reasons.push(`综合评分${scores.totalScore.toFixed(0)}分`);

    if (opportunityType === 'live_driven') {
      reasons.push(`直播带货占比${threeDimFusion.liveRatio.toFixed(0)}%`);
      reasons.push(`直播销量${threeDimFusion.liveSales.toLocaleString()}件`);
    }

    if (opportunityType === 'dark_horse') {
      reasons.push(`增长潜力${scores.growthPotential.toFixed(0)}分`);
      reasons.push(`价格竞争力${scores.priceCompetitiveness.toFixed(0)}分`);
    }

    if (opportunityType === 'blue_ocean') {
      reasons.push(`价格竞争力${scores.priceCompetitiveness.toFixed(0)}分`);
      reasons.push(`市场验证${scores.marketValidation.toFixed(0)}分`);
    }

    if (opportunityType === 'red_ocean') {
      reasons.push(`销量${product.salesVolume.toLocaleString()}件`);
      reasons.push(`排名#${product.rank}`);
    }

    return reasons.join(' | ');
  }

  /**
   * 完整评分流程（基于Plan C架构）
   */
  static scoreProduct(product: AggregatedProduct): ScoredProduct {
    // 1. 计算八维度评分
    const scores = this.calculateScores(product);

    // 2. 使用MultiRankAggregator的商机分层逻辑（Plan C版本）
    const opportunityType = MultiRankAggregator.detectOpportunityType(product, scores);

    // 3. 生成行动建议
    const actionItems = MultiRankAggregator.generateActionItems(opportunityType, product, scores);

    // 4. 生成推理依据
    const reasoning = this.generateReasoning(product, scores, opportunityType);

    // 5. 计算置信度
    const confidence = this.calculateConfidence(product, scores, opportunityType);

    const opportunityLayer: OpportunityLayer = {
      opportunityType,
      confidence,
      actionItems,
      reasoning,
    };

    return {
      ...product,
      scores,
      opportunityLayer,
    };
  }
}

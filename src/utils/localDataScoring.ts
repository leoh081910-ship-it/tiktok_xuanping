/**
 * v3.1.5 评分器 - 视觉趋势匹配版本
 *
 * 改进内容：
 * 1. 【v3.1.1】解决榜单热度与市场验证的共线性问题
 * 2. 【v3.1.1】增长率降级引入绝对值门槛
 * 3. 【v3.1.1】优化 CTR 评分曲线
 * 4. 【v3.1.1】添加版本追踪字段
 * 5. 【v3.1.5】从"图片数量"到"视觉趋势匹配"的革命性转变
 *    - 维度名称变更: image_quality → visual_trend_match
 *    - 权重提升: 5% → 10%
 *    - 新增商机类型识别: follower, potential_hit, disruptor
 *    - 新增 visual_trend_analysis 详细分析
 */

import type { Product } from '@/lib/types';
import { analyzeVisualTrend, type VisualTrendAnalysis } from './visualTrendScoring';
import { loadTrendKeywords } from './trendKeywordExtractor';

// ============================================================================
// 评分维度配置（v3.1.5 视觉趋势匹配版）
// ============================================================================

const DIMENSION_WEIGHTS = {
  ranking_hot: 0.25,        // 榜单热度：侧重当前爆发力（rank, CTR, growth）
  competition_opportunity: 0.20,  // 竞争机会：基于同类产品数量
  market_validation: 0.15,  // 市场验证：侧重历史稳定性（total sales, clicks）
  arbitrage: 0.15,          // 价差套利：基于 profitMargin、price
  growth_trend: 0.10,       // 增长趋势：基于 growth.rate、growth.trend
  visual_trend_match: 0.10, // 【v3.1.5】视觉趋势匹配：基于文本标签匹配（权重提升到10%）
  category_fit: 0.05,       // 类目适配：基于 category
  keyword_potential: 0.00,  // 【v3.1.5】移除，因为与 visual_trend_match 重复
};

// ============================================================================
// 常量定义（新增）
// ============================================================================

const MIN_SALES_FOR_GROWTH_INFER = 10; // 增长率推断的最小销量门槛

// ============================================================================
// 8维度评分算法（v3.1.1 优化版）
// ============================================================================

/**
 * 维度1: 榜单热度评分 (0-100分) - 权重 25%
 * 【v3.1.1 改进】侧重"当前爆发力"，移除 GMV 避免与销量重复
 * 基于: rank, CTR, growth.rate
 */
function calculateRankingHotScore(product: Product): number {
  const { rankingData, growth } = product;

  // 降级策略：使用增长率推断热度
  if (!rankingData) {
    // 【v3.1.1 改进】引入绝对值门槛，避免小基数虚高
    if (product.sales.monthly >= MIN_SALES_FOR_GROWTH_INFER) {
      return Math.min(60, growth.rate * 1.5);
    } else {
      return 20; // 销量太低，增长率不可信，给基础分
    }
  }

  let totalScore = 0;

  // 1. 排名评分 (0-40分) - 【v3.1.1】权重从15分提高到40分
  // 排名越靠前，商品当前热度越高
  if (rankingData.rank) {
    const rank = rankingData.rank;
    if (rank <= 10) totalScore += 40;
    else if (rank <= 50) totalScore += 35;
    else if (rank <= 100) totalScore += 30;
    else if (rank <= 500) totalScore += 20;
    else totalScore += 10;
  } else {
    totalScore += 10;
  }

  // 2. CTR 评分 (0-35分) - 【v3.1.1】权重从20分提高到35分，阈值优化
  // CTR = 点击率，反映商品吸引力
  if (rankingData.ctr) {
    const ctr = rankingData.ctr * 100; // 转换为百分比
    // 【v3.1.1 改进】调整阈值，使评分分布更合理（TikTok CTR 通常1-3%）
    if (ctr >= 3) totalScore += 35; // 满分阈值从5%降到3%
    else if (ctr >= 2) totalScore += 30;
    else if (ctr >= 1.5) totalScore += 25;
    else if (ctr >= 1) totalScore += 18;
    else if (ctr >= 0.5) totalScore += 10;
    else totalScore += Math.min(5, ctr * 10);
  } else {
    totalScore += 8;
  }

  // 3. 增长率评分 (0-25分) - 【v3.1.1】新增到榜单热度中
  // 增长率高说明当前势头好
  if (growth.rate >= 50) totalScore += 25;
  else if (growth.rate >= 40) totalScore += 22;
  else if (growth.rate >= 30) totalScore += 18;
  else if (growth.rate >= 20) totalScore += 14;
  else if (growth.rate >= 10) totalScore += 10;
  else totalScore += Math.min(5, growth.rate / 2);

  return Math.min(100, totalScore);
}

/**
 * 维度2: 竞争机会评分 (0-100分) - 权重 20%
 * 基于 rankingData.productCount：同类产品数量越少，机会越大
 */
function calculateCompetitionOpportunityScore(product: Product): number {
  const { rankingData, competition } = product;

  // 优先使用真实的同类产品数量
  if (rankingData?.productCount !== undefined) {
    const productCount = rankingData.productCount;

    // 同类产品越少，蓝海机会越大
    if (productCount <= 10) return 100;
    else if (productCount <= 20) return 90;
    else if (productCount <= 50) return 75;
    else if (productCount <= 100) return 60;
    else if (productCount <= 200) return 45;
    else if (productCount <= 500) return 30;
    else if (productCount <= 1000) return 20;
    else return 10; // 红海市场，竞争激烈
  }

  // 降级：使用 competition.score
  return competition.score || 50;
}

/**
 * 维度3: 市场验证评分 (0-100分) - 权重 15%
 * 【v3.1.1 改进】侧重"历史稳定性"，使用总销量和点击量
 * 基于: sales.total, clicks
 */
function calculateMarketValidationScore(product: Product): number {
  const { sales, rankingData } = product;

  let totalScore = 0;

  // 1. 总销量评分 (0-60分) - 【v3.1.1】改用总销量，避免与GMV重复
  // 总销量反映商品的历史市场接受度
  const totalSales = sales.total;
  if (totalSales >= 50000) totalScore += 60;
  else if (totalSales >= 20000) totalScore += 50;
  else if (totalSales >= 10000) totalScore += 40;
  else if (totalSales >= 5000) totalScore += 30;
  else if (totalSales >= 1000) totalScore += 20;
  else if (totalSales >= 100) totalScore += 10;
  else totalScore += 5;

  // 2. 点击量评分 (0-40分) - 【v3.1.1】新增，反映历史流量
  // 点击量高说明商品有持续的曝光
  if (rankingData?.clicks) {
    const clicks = rankingData.clicks;
    if (clicks >= 5000) totalScore += 40;
    else if (clicks >= 2000) totalScore += 35;
    else if (clicks >= 1000) totalScore += 30;
    else if (clicks >= 500) totalScore += 25;
    else if (clicks >= 100) totalScore += 18;
    else totalScore += Math.min(10, clicks / 10);
  } else {
    totalScore += 10;
  }

  return Math.min(100, totalScore);
}

/**
 * 维度4: 价差套利评分 (0-100分) - 权重 15%
 * 基于 profitMargin、price、discount
 */
function calculateArbitrageScore(product: Product): number {
  const { price, profitMargin } = product;

  let totalScore = 0;

  // 1. 利润率评分 (0-50分)
  if (profitMargin >= 50) totalScore += 50;
  else if (profitMargin >= 40) totalScore += 42;
  else if (profitMargin >= 30) totalScore += 35;
  else if (profitMargin >= 20) totalScore += 28;
  else if (profitMargin >= 10) totalScore += 20;
  else totalScore += 10;

  // 2. 折扣评分 (0-25分)
  // 折扣越高，套利空间越大
  if (price.discount) {
    totalScore += Math.min(25, (price.discount / 50) * 25);
  } else {
    totalScore += 10;
  }

  // 3. 价格合理性 (0-25分)
  // 价格适中（¥10-$50）更利于套利
  const priceValue = price.value;
  if (priceValue >= 10 && priceValue <= 50) totalScore += 25;
  else if (priceValue > 5 && priceValue <= 80) totalScore += 20;
  else if (priceValue > 0 && priceValue <= 100) totalScore += 15;
  else totalScore += 10;

  return Math.min(100, totalScore);
}

/**
 * 维度5: 增长趋势评分 (0-100分) - 权重 10%
 * 基于 growth.rate、growth.trend
 */
function calculateGrowthTrendScore(product: Product): number {
  const { growth } = product;

  let totalScore = 0;

  // 1. 趋势方向 (0-50分)
  if (growth.trend === 'up') totalScore += 50;
  else if (growth.trend === 'stable') totalScore += 30;
  else totalScore += 10;

  // 2. 增长率幅度 (0-50分)
  if (growth.rate >= 50) totalScore += 50;
  else if (growth.rate >= 40) totalScore += 42;
  else if (growth.rate >= 30) totalScore += 35;
  else if (growth.rate >= 20) totalScore += 28;
  else if (growth.rate >= 10) totalScore += 20;
  else if (growth.rate >= 5) totalScore += 15;
  else totalScore += Math.min(10, growth.rate * 2);

  return Math.min(100, totalScore);
}

/**
 * 维度6: 视觉趋势匹配评分 (0-100分) - 权重 10%
 * 【v3.1.5 革命性改进】从"图片数量"到"视觉趋势匹配"
 * 基于：文本标签匹配（短期） → AI 视觉 API（长期）
 *
 * 识别三种商机类型：
 * - 跟款神器 (Follower): 与爆款风格高度相似（≥90分）
 * - 潜力黑马 (Potential Hit): 符合热门视觉风格（60-89分）
 * - 视觉差异化 (Disruptor): CTR高但风格独特
 */
async function calculateVisualTrendMatchScore(
  product: Product,
  trendKeywords: string[]
): Promise<{ score: number; analysis: VisualTrendAnalysis }> {
  // 使用视觉趋势评分模块
  const analysis = analyzeVisualTrend(product, trendKeywords, product.rankingData);

  return {
    score: analysis.score,
    analysis,
  };
}

/**
 * 维度7: 类目适配评分 (0-100分) - 权重 5%
 * 【v3.1.1 改进】支持自定义类目权重
 * 基于 category.primary - 热门类目加分
 */
function calculateCategoryFitScore(
  product: Product,
  customCategoryWeights?: Map<string, number>
): number {
  const category = product.category.primary;

  // 优先使用自定义权重
  if (customCategoryWeights && customCategoryWeights.has(category)) {
    return customCategoryWeights.get(category)!;
  }

  // 默认热门类目排序
  const hotCategories: Record<string, number> = {
    beauty: 100,        // 美妆护肤 - 需求旺盛
    fashion: 95,        // 时尚服饰 - 常青树
    electronics: 90,    // 3C数码 - 高客单价
    home: 88,          // 家居生活 - 刚需
    baby: 85,          // 母婴用品 - 高增长
    pet: 80,           // 宠物用品 - 新兴市场
    auto: 75,          // 汽车配件 - 细分市场
    others: 60,        // 其他类目
  };

  return hotCategories[category] || 60;
}

// ============================================================================
// 综合评分计算（v3.1.5 视觉趋势匹配版）
// ============================================================================

/**
 * 【v3.1.5】计算数据完整度
 */
function calculateDataCompleteness(product: Product): number {
  let completeness = 0;
  const totalFields = 10;

  if (product.rankingData) completeness += 4;
  if (product.sales.total > 0) completeness += 2;
  if (product.growth.rate > 0) completeness += 1;
  if (product.images.length > 0) completeness += 1;
  if (product.profitMargin > 0) completeness += 1;
  if (product.tiktokData?.hashtags) completeness += 1;

  return (completeness / totalFields) * 100;
}

/**
 * 【v3.1.5 改进】ProductScores 接口 - 视觉趋势匹配版
 */
export interface ProductScores {
  // ========== 版本追踪（新增） ==========
  score_version: 'v3.1.5';
  scored_at: string;  // ISO 8601 时间戳

  // ========== 基础信息 ==========
  product_id: string;
  product: Product;

  // ========== 8维度得分 ==========
  ranking_hot_score: number;
  competition_opportunity_score: number;
  market_validation_score: number;
  arbitrage_score: number;
  growth_trend_score: number;
  visual_trend_match_score: number;  // 【v3.1.5】从 image_quality 改为 visual_trend_match
  category_fit_score: number;

  // ========== 商机类型识别（v3.1.5 新增） ==========
  visual_trend_analysis: {
    type: 'follower' | 'potential_hit' | 'disruptor' | 'normal';
    confidence: 'high' | 'medium' | 'low';
    matchedKeywords: string[];
    description: string;
  };

  // ========== 综合得分 ==========
  comprehensive_score: number;

  // ========== 推荐等级 ==========
  recommendation_level: 'super_opportunity' | 'strong_recommend' | 'recommend' | 'watch' | 'not_recommend';

  // ========== 机会标志 ==========
  opportunity_flags: {
    is_super_opportunity: boolean;
    is_viral_potential: boolean;
    is_arbitrage_opportunity: boolean;
    is_blue_ocean: boolean;
    is_fast_growth: boolean;
    is_follower: boolean;      // 【v3.1.5 新增】跟款神器
    is_potential_hit: boolean; // 【v3.1.5 新增】潜力黑马
    is_disruptor: boolean;     // 【v3.1.5 新增】视觉差异化
  };

  // ========== 利润分析 ==========
  profit_analysis: {
    net_profit_cny: number;
    profit_margin: number;
  };

  // ========== 评分元数据（新增） ==========
  scoring_metadata?: {
    has_missing_data: boolean;  // 是否有缺失数据
    degraded_dimensions: string[];  // 使用降级策略的维度
    data_completeness: number;  // 数据完整度 0-100
    trend_keywords_count?: number; // 使用的趋势关键词数量
    scoring_mode: 'text_based' | 'ai_visual';  // 评分模式
  };
}

/**
 * 【v3.1.5】计算单个商品的完整评分（异步版本 - 支持视觉趋势匹配）
 *
 * @param product - 商品数据
 * @param options - 评分选项
 * @returns Promise<ProductScores> 完整的评分结果
 */
export async function calculateProductScoresAsync(
  product: Product,
  options?: ScoringOptions
): Promise<ProductScores> {
  const now = new Date().toISOString();
  const degradedDimensions: string[] = [];

  // 获取趋势关键词
  let trendKeywords = options?.trendKeywords;
  if (!trendKeywords) {
    trendKeywords = await loadTrendKeywords();
  }

  // 1. 计算各维度评分
  const ranking_hot_score = calculateRankingHotScore(product);
  const competition_opportunity_score = calculateCompetitionOpportunityScore(product);
  const market_validation_score = calculateMarketValidationScore(product);
  const arbitrage_score = calculateArbitrageScore(product);
  const growth_trend_score = calculateGrowthTrendScore(product);

  // 【v3.1.5】视觉趋势匹配评分（异步）
  const { score: visual_trend_match_score, analysis } =
    await calculateVisualTrendMatchScore(product, trendKeywords);

  const category_fit_score = calculateCategoryFitScore(product, options?.customCategoryWeights);

  // 追踪降级维度
  if (!product.rankingData) {
    degradedDimensions.push('ranking_hot');
  }

  // 2. 综合得分（加权求和）
  const comprehensive_score =
    ranking_hot_score * DIMENSION_WEIGHTS.ranking_hot +
    competition_opportunity_score * DIMENSION_WEIGHTS.competition_opportunity +
    market_validation_score * DIMENSION_WEIGHTS.market_validation +
    arbitrage_score * DIMENSION_WEIGHTS.arbitrage +
    growth_trend_score * DIMENSION_WEIGHTS.growth_trend +
    visual_trend_match_score * DIMENSION_WEIGHTS.visual_trend_match +
    category_fit_score * DIMENSION_WEIGHTS.category_fit;

  // 3. 推荐等级
  let recommendation_level: ProductScores['recommendation_level'];
  if (comprehensive_score >= 75 && product.profitMargin >= 35) {
    recommendation_level = 'super_opportunity';
  } else if (comprehensive_score >= 65 && product.profitMargin >= 30) {
    recommendation_level = 'strong_recommend';
  } else if (comprehensive_score >= 55 && product.profitMargin >= 25) {
    recommendation_level = 'recommend';
  } else if (comprehensive_score >= 45) {
    recommendation_level = 'watch';
  } else {
    recommendation_level = 'not_recommend';
  }

  // 4. 机会标志
  const opportunity_flags = {
    is_super_opportunity: comprehensive_score >= 75 && product.profitMargin >= 35,
    is_viral_potential: ranking_hot_score >= 70,
    is_arbitrage_opportunity: arbitrage_score >= 70 && product.profitMargin >= 40,
    is_blue_ocean: competition_opportunity_score >= 80,
    is_fast_growth: growth_trend_score >= 70,
    // 【v3.1.5】新增商机类型标志
    is_follower: analysis.type === 'follower',
    is_potential_hit: analysis.type === 'potential_hit',
    is_disruptor: analysis.type === 'disruptor',
  };

  // 5. 利润分析
  const profit_analysis = {
    net_profit_cny: product.price.value * (product.profitMargin / 100) * 7.25,
    profit_margin: product.profitMargin,
  };

  // 6. 构建返回结果
  return {
    score_version: 'v3.1.5',
    scored_at: now,

    product_id: product.id,
    product,

    ranking_hot_score,
    competition_opportunity_score,
    market_validation_score,
    arbitrage_score,
    growth_trend_score,
    visual_trend_match_score,
    category_fit_score,

    // 【v3.1.5】视觉趋势分析结果
    visual_trend_analysis: {
      type: analysis.type,
      confidence: analysis.confidence,
      matchedKeywords: analysis.matchedKeywords,
      description: analysis.description,
    },

    comprehensive_score,
    recommendation_level,
    opportunity_flags,
    profit_analysis,

    scoring_metadata: {
      has_missing_data: degradedDimensions.length > 0,
      degraded_dimensions,
      data_completeness: calculateDataCompleteness(product),
      trend_keywords_count: trendKeywords.length,
      scoring_mode: options?.scoringMode || 'text_based',
    },
  };
}

/**
 * 【v3.1.5】批量计算产品评分（异步版本）
 */
export async function calculateAllProductScoresAsync(
  products: Product[],
  options?: ScoringOptions
): Promise<ProductScores[]> {
  // 并行处理所有商品的评分
  const scorePromises = products.map(p => calculateProductScoresAsync(p, options));
  const scores = await Promise.all(scorePromises);

  // 按综合得分降序排序
  return scores.sort((a, b) => b.comprehensive_score - a.comprehensive_score);
}

/**
 * 【v3.1.5 兼容版】同步评分函数
 * 保持向后兼容，使用默认的视觉趋势评分（基于预定义关键词）
 */
export function calculateProductScores(
  product: Product,
  options?: ScoringOptions
): ProductScores {
  const now = new Date().toISOString();

  // 简化的关键词匹配（预定义关键词）
  const productText = (
    product.name + ' ' +
    (product.tiktokData?.hashtags?.join(' ') || '')
  ).toLowerCase();

  const trendKeywords = [
    'y2k', 'vintage', 'retro', 'aesthetic', 'pearl', 'beaded', 'gold',
    'silver', 'plated', 'korean', 'minimalist', 'floral', 'summer',
    'cute', 'kawaii', 'boho', 'chic', 'elegant', 'luxury', 'premium'
  ];

  let matchCount = 0;
  const matchedKeywords: string[] = [];

  trendKeywords.forEach(keyword => {
    if (productText.includes(keyword)) {
      matchCount++;
      matchedKeywords.push(keyword);
    }
  });

  // 简化评分
  let visual_trend_match_score: number;
  let type: VisualTrendAnalysis['type'];
  let confidence: VisualTrendAnalysis['confidence'];
  let description: string;

  if (matchCount >= 4) {
    visual_trend_match_score = 100;
    type = 'follower';
    confidence = 'high';
    description = '跟款神器：直接蹭流量，转化率有保障';
  } else if (matchCount >= 2) {
    visual_trend_match_score = 80;
    type = 'potential_hit';
    confidence = 'medium';
    description = '潜力黑马：符合审美趋势，有爆款潜质';
  } else if (matchCount === 1) {
    visual_trend_match_score = 60;
    type = 'normal';
    confidence = 'low';
    description = '普通商品：视觉风格较单一';
  } else {
    visual_trend_match_score = 40;
    type = 'normal';
    confidence = 'low';
    description = '普通商品：视觉风格不符合当前趋势';
  }

  // 计算其他维度
  const ranking_hot_score = calculateRankingHotScore(product);
  const competition_opportunity_score = calculateCompetitionOpportunityScore(product);
  const market_validation_score = calculateMarketValidationScore(product);
  const arbitrage_score = calculateArbitrageScore(product);
  const growth_trend_score = calculateGrowthTrendScore(product);
  const category_fit_score = calculateCategoryFitScore(product, options?.customCategoryWeights);

  // 综合得分
  const comprehensive_score =
    ranking_hot_score * DIMENSION_WEIGHTS.ranking_hot +
    competition_opportunity_score * DIMENSION_WEIGHTS.competition_opportunity +
    market_validation_score * DIMENSION_WEIGHTS.market_validation +
    arbitrage_score * DIMENSION_WEIGHTS.arbitrage +
    growth_trend_score * DIMENSION_WEIGHTS.growth_trend +
    visual_trend_match_score * DIMENSION_WEIGHTS.visual_trend_match +
    category_fit_score * DIMENSION_WEIGHTS.category_fit;

  // 推荐等级
  let recommendation_level: ProductScores['recommendation_level'];
  if (comprehensive_score >= 75 && product.profitMargin >= 35) {
    recommendation_level = 'super_opportunity';
  } else if (comprehensive_score >= 65 && product.profitMargin >= 30) {
    recommendation_level = 'strong_recommend';
  } else if (comprehensive_score >= 55 && product.profitMargin >= 25) {
    recommendation_level = 'recommend';
  } else if (comprehensive_score >= 45) {
    recommendation_level = 'watch';
  } else {
    recommendation_level = 'not_recommend';
  }

  // 机会标志
  const opportunity_flags = {
    is_super_opportunity: comprehensive_score >= 75 && product.profitMargin >= 35,
    is_viral_potential: ranking_hot_score >= 70,
    is_arbitrage_opportunity: arbitrage_score >= 70 && product.profitMargin >= 40,
    is_blue_ocean: competition_opportunity_score >= 80,
    is_fast_growth: growth_trend_score >= 70,
    is_follower: type === 'follower',
    is_potential_hit: type === 'potential_hit',
    is_disruptor: type === 'disruptor',
  };

  const profit_analysis = {
    net_profit_cny: product.price.value * (product.profitMargin / 100) * 7.25,
    profit_margin: product.profitMargin,
  };

  return {
    score_version: 'v3.1.5',
    scored_at: now,

    product_id: product.id,
    product,

    ranking_hot_score,
    competition_opportunity_score,
    market_validation_score,
    arbitrage_score,
    growth_trend_score,
    visual_trend_match_score,
    category_fit_score,

    visual_trend_analysis: {
      type,
      confidence,
      matchedKeywords,
      description,
    },

    comprehensive_score,
    recommendation_level,
    opportunity_flags,
    profit_analysis,

    scoring_metadata: {
      has_missing_data: !product.rankingData,
      degraded_dimensions: !product.rankingData ? ['ranking_hot'] : [],
      data_completeness: calculateDataCompleteness(product),
      trend_keywords_count: trendKeywords.length,
      scoring_mode: 'text_based',
    },
  };
}

/**
 * 【v3.1.5】批量计算产品评分（同步版本）
 */
export function calculateAllProductScores(
  products: Product[],
  options?: ScoringOptions
): ProductScores[] {
  return products.map(p => calculateProductScores(p, options))
    .sort((a, b) => b.comprehensive_score - a.comprehensive_score);
}

/**
 * 【v3.1.5】版本迁移工具
 * 用于向后兼容，将旧版本数据升级到新版本
 */
export function migrateScores(oldScores: any): ProductScores {
  // 检测旧版本字段
  const hasOldImageQuality = 'image_quality_score' in oldScores;
  const hasKeywordPotential = 'keyword_potential_score' in oldScores;

  if (!oldScores.score_version || oldScores.score_version < 'v3.1.5') {
    // 迁移 v3.1.1 或更早的数据
    const migrated: ProductScores = {
      ...oldScores,
      score_version: 'v3.1.5',
      scored_at: oldScores.scored_at || new Date().toISOString(),
    } as ProductScores;

    // 添加视觉趋势相关字段
    if (hasOldImageQuality) {
      migrated.visual_trend_match_score = oldScores.image_quality_score;
    } else {
      migrated.visual_trend_match_score = 50; // 默认中等
    }

    // 添加商机类型分析（根据现有数据推断）
    migrated.visual_trend_analysis = {
      type: inferOpportunityType(oldScores, migrated),
      confidence: 'low',
      matchedKeywords: [],
      description: '从旧版本迁移，自动推断商机类型',
    };

    // 添加新的机会标志
    const opportunity_flags = oldScores.opportunity_flags || {};
    migrated.opportunity_flags = {
      ...opportunity_flags,
      is_follower: false,
      is_potential_hit: false,
      is_disruptor: false,
    };

    // 添加评分元数据
    migrated.scoring_metadata = {
      has_missing_data: false,
      degraded_dimensions: [],
      data_completeness: 100,
      trend_keywords_count: 20,
      scoring_mode: 'text_based',
    };

    return migrated;
  }
  return oldScores as ProductScores;
}

/**
 * 【v3.1.5 辅助函数】根据旧版评分推断商机类型
 */
function inferOpportunityType(
  oldScores: any,
  newScores: ProductScores
): 'follower' | 'potential_hit' | 'disruptor' | 'normal' {
  // 如果有视觉趋势评分，使用评分推断
  if (newScores.visual_trend_match_score >= 90) {
    return 'follower';
  } else if (newScores.visual_trend_match_score >= 60) {
    return 'potential_hit';
  } else if (oldScores.visual_trend_analysis?.type) {
    return oldScores.visual_trend_analysis.type;
  }

  // 根据综合得分推断
  if (newScores.comprehensive_score >= 75) {
    return 'potential_hit';
  }
  return 'normal';
}

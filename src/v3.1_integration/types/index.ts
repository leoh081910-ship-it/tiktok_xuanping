/**
 * TikTok选品系统 v3.1 - 类型定义
 *
 * 定义所有数据结构、评分模型、特征工程的类型
 */

// ============================================================================
// 国家和货币类型
// ============================================================================

export type CountryCode = 'SG' | 'MY' | 'TH' | 'VN';

export interface CountryConfig {
  name: string;
  name_zh: string;
  currency: string;
  exchange_rate_to_cny: number;
  cost_config: CostConfig;
}

export interface CostConfig {
  platform_commission: number;  // 平台佣金率
  transaction_fee: number;       // 交易费率
  vat_rate: number;              // 增值税率
  shipping_cost_cny: number;     // 运费（人民币）
  other_cost_cny: number;        // 其他成本（人民币）
}

// ============================================================================
// 数据源类型
// ============================================================================

export type DataSourceType = 'product_opportunities' | 'market_rankings' | 'keyword_rankings' | 'third_party_data';

export interface DataSourceConfig {
  version: string;
  last_updated: string;
  data_sources: {
    product_opportunities: SourceGroup;
    market_rankings: SourceGroup;
    keyword_rankings: SourceGroup;
    third_party_data: SourceGroup;
  };
  countries: Record<CountryCode, CountryConfig>;
  scoring_dimensions: ScoringDimensionsConfig;
  output_settings: OutputSettings;
}

export interface SourceGroup {
  name: string;
  description: string;
  sources: Source[];
  total_sources: number;
}

export interface Source {
  id: string;
  name: string;
  api_endpoint?: string;
  api_key_env?: string;
  countries: CountryCode[];
  update_frequency: 'realtime' | 'daily' | 'weekly' | 'monthly';
  priority: 'high' | 'medium' | 'low';
  fields: string[];
  time_ranges?: string[];
}

// ============================================================================
// 商品机会数据类型
// ============================================================================

export interface ProductOpportunity {
  // 基础信息
  id: string;
  title: string;
  image_url: string;
  country: CountryCode;

  // 价格和销量
  price: {
    value: number;
    currency: string;
  };
  sales: number;
  gmv: number;
  ctr: number;

  // 数据源标识
  source: 'tk精选推荐' | 'tk商品推荐' | 'tk新品推荐' | 'tk关键词推荐';

  // 时间戳
  collected_at: string;
}

// ============================================================================
// 榜单数据类型
// ============================================================================

export interface RankingProduct {
  id: string;
  title: string;
  price: {
    value: number;
    currency: string;
  };
  gmv: number;
  ctr: number;
  rank: number;
  country: CountryCode;
  time_range: '7天' | '28天';
  source: 'tk总榜' | 'tk视频榜' | 'tk商品卡' | 'tk新品榜';
  collected_at: string;
}

// ============================================================================
// 关键词数据类型
// ============================================================================

export interface KeywordData {
  keyword: string;
  country: CountryCode;
  time_range: '7天' | '28天';

  // 搜索量指标
  search_volume: number;
  clicks: number;
  product_clicks: number;

  // 机会指标
  sku_sales_index: number;
  selling_products: number;
  avg_price: number;
  ctr_index: number;
  opportunity_score: number;

  // 趋势指标（rising term）
  growth_rate?: number;

  source: 'top_search_term' | 'rising_term' | 'high_potential';
  collected_at: string;
}

// ============================================================================
// 第三方数据类型
// ============================================================================

export interface ThirdPartyProductData {
  product_id: string;
  product_heat: number;      // 商品热度
  sales: number;             // 销量
  user_rating: number;        // 用户评分（0-5）
  review_count: number;       // 评价数
  source: 'echotik' | 'fastmoss' | 'shopee';
  country: CountryCode;
  collected_at: string;
}

// ============================================================================
// 商品特征矩阵类型（v3.1 整合）
// ============================================================================

export interface ProductFeatureMatrix {
  // 基础信息
  id: string;
  title: string;
  image_url: string;
  country: CountryCode;
  collected_at: string;

  // ========== 8维度特征 ==========

  // 维度1: 社交爆火特征（v2.1）
  social_viral_features: {
    tiktok_heat_index: number;           // TikTok热度指数（0-100）
    hashtag_engagement: number;          // 标签参与度（0-100）
    content_trend_score: number;         // 内容趋势性（0-100）
    keyword_match_score: number;         // 关键词匹配度（0-100）
  };

  // 维度2: 价差套利特征（v2.1+v6.4）
  arbitrage_features: {
    profit_margin: number;              // 利润率（0-50%）
    price_gap: number;                  // 价差绝对值（0-100）
    price_reasonable_score: number;      // 价格合理性（0-100）
    logistics_cost_ratio: number;        // 物流成本占比（0-50%）
  };

  // 维度3: 市场验证特征（v2.1）
  market_validation_features: {
    shopee_sales: number;             // Shopee销量（0-10000）
    user_rating: number;               // 用户评分（0-5）
    review_count: number;              // 评价数（0-1000）
    conversion_rate: number;           // 转化率（0-10%）
  };

  // 维度4: 图片匹配特征（v3.0）
  image_matching_features: {
    clip_embedding: number[];           // CLIP embedding向量（512维）
    avg_clip_similarity: number;        // 平均CLIP相似度（0-1）
    top5_similar_products: string[];    // Top-5相似商品ID列表
    image_quality_score: number;        // 图片质量评分（0-100）
  };

  // 维度5: 榜单热度特征（v6.4）
  ranking_hot_features: {
    ranking_count: number;             // 榜单出现次数（0-4）
    ranking_gmv: number;               // 榜单GMV（0-100000）
    ranking_ctr: number;               // 榜单CTR（0-10%）
    ranking_position: number;            // 榜单排名（1-100）
  };

  // 维度6: 关键词趋势特征（v6.4）
  keyword_trend_features: {
    keyword_search_volume: number;     // 关键词搜索量（0-100000）
    search_growth_rate: number;        // 搜索增长率（-1到+1）
    gap_index: number;                  // Gap指数（0-1000）
    competing_products: number;         // 竞争商品数（0-100）
  };

  // 维度7: 排名趋势特征（v6.4）
  rank_trend_features: {
    rank_change: number;                // 排名变化（-100到+100）
    rank_change_rate: number;           // 增长率（-1到+1）
    is_potential_dark_horse: boolean;  // 潜力黑马标志
    trend_direction: 'rising' | 'stable' | 'declining';  // 趋势方向
  };

  // 维度8: 内容偏好特征（v6.4）
  content_preference_features: {
    content_preference: 'video_driven' | 'mall_driven' | 'balanced';  // 内容偏好
    content_gap_flag: boolean;         // 内容缺口标志
    video_value_score: number;         // 视频价值分数（0-100）
    conversion_efficiency: number;       // 转化效率（0-1）
  };
}

// ============================================================================
// 评分结果类型
// ============================================================================

export interface ComprehensiveScores {
  product_id: string;
  country: CountryCode;

  // 8个维度得分（归一化到0-100）
  social_viral_score: number;       // 社交爆火得分
  arbitrage_score: number;          // 价差套利得分
  market_validation_score: number;   // 市场验证得分
  image_matching_score: number;      // 图片匹配得分
  ranking_hot_score: number;        // 榜单热度得分
  keyword_trend_score: number;      // 关键词趋势得分
  rank_trend_score: number;         // 排名趋势得分
  content_preference_score: number;  // 内容偏好得分

  // 综合得分（加权求和）
  comprehensive_score: number;       // 0-100分

  // 推荐等级
  recommendation_level: 'super_opportunity' | 'strong_recommend' | 'recommend' | 'watch' | 'not_recommend';

  // 趋势标签
  trend_tags: TrendTag[];

  // 利润分析
  profit_analysis: ProfitAnalysis;
}

export interface TrendTag {
  type: 'potential_dark_horse' | 'content_gap' | 'search_surge' | 'rank_rising' | 'rank_stable' | 'rank_declining';
  label: string;
  icon: string;
}

export interface ProfitAnalysis {
  // 收入
  gmv_local: number;              // 本币GMV
  gmv_cny: number;               // 人民币GMV

  // 成本
  platform_commission_local: number;  // 平台佣金（本币）
  transaction_fee_local: number;     // 交易费（本币）
  vat_local: number;                // 增值税（本币）
  procurement_cost_local: number;   // 采购成本（本币，假设30%）
  total_fees_local: number;        // 总费用（本币）

  platform_commission_cny: number;  // 平台佣金（人民币）
  transaction_fee_cny: number;     // 交易费（人民币）
  vat_cny: number;                // 增值税（人民币）
  procurement_cost_cny: number;   // 采购成本（人民币）
  total_fees_cny: number;          // 总费用（人民币）

  // 固定成本
  shipping_cost_cny: number;       // 运费（人民币）
  other_cost_cny: number;          // 其他成本（人民币）

  // 利润
  net_profit_cny: number;          // 净利润（人民币）
  profit_margin: number;            // 利润率（%）

  // 成本分解
  cost_breakdown: {
    platform_commission: number;    // 平台佣金占比
    transaction_fee: number;        // 交易费占比
    vat: number;                    // 增值税占比
    procurement_cost: number;       // 采购成本占比
    shipping_cost: number;           // 运费占比
    other_cost: number;             // 其他成本占比
  };
}

// ============================================================================
// 评分维度配置类型
// ============================================================================

export interface ScoringDimensionsConfig {
  social_viral: DimensionConfig;
  arbitrage: DimensionConfig;
  market_validation: DimensionConfig;
  image_matching: DimensionConfig;
  ranking_hot: DimensionConfig;
  keyword_trend: DimensionConfig;
  rank_trend: DimensionConfig;
  content_preference: DimensionConfig;
}

export interface DimensionConfig {
  name: string;
  weight: number;                   // 0-1之间
  source_system: string;
  features: Record<string, FeatureConfig>;
}

export interface FeatureConfig {
  range?: [number, number];
  weight?: number;
  type?: 'number' | 'boolean' | 'enum' | 'array' | 'vector';
  dimensions?: number;
  description?: string;
  values?: string[];
  enum?: string[];
}

// ============================================================================
// 输出设置类型
// ============================================================================

export interface OutputSettings {
  csv_files: string[];
  html_report: string;
  recommendation_levels: Record<string, RecommendationLevel>;
}

export interface RecommendationLevel {
  name: string;
  min_score?: number;
  max_score?: number;
  min_profit_margin?: number;
  icon: string;
}

// ============================================================================
// 数据采集结果类型
// ============================================================================

export interface DataCollectionResult {
  source_id: string;
  source_name: string;
  success: boolean;
  products_count: number;
  errors?: string[];
  collected_at: string;
  country: CountryCode;
}

export interface BatchCollectionResult {
  total_sources: number;
  successful_sources: number;
  failed_sources: number;
  total_products: number;
  results: DataCollectionResult[];
  completed_at: string;
}

// ============================================================================
// 工具函数类型
// ============================================================================

export type DataFileType = 'product_opportunities' | 'rankings' | 'keywords' | 'third_party';

export interface DataFile {
  type: DataFileType;
  country: CountryCode;
  time_range?: string;
  data: any[];
  filename: string;
  created_at: string;
}

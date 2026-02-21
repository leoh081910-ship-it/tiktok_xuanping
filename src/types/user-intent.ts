/**
 * 用户意图类型定义
 * Phase 1: 用户意图识别系统 - 基础层
 *
 * 让系统理解用户是谁、想要什么、处于什么阶段
 */

// ============ 用户画像类型 ============

/**
 * 用户画像类型
 */
export type UserPersona = 'newbie' | 'growing' | 'mature';

/**
 * 用户画像详情
 */
export interface PersonaDetails {
  id: UserPersona;
  name: string;
  description: string;
  experienceLevel: string;
  characteristics: string[];
  icon: string;
}

/**
 * 用户画像定义
 */
export const USER_PERSONAS: Record<UserPersona, PersonaDetails> = {
  newbie: {
    id: 'newbie',
    name: '新手卖家',
    description: '刚开始TikTok电商之旅，需要快速起量和低风险的选品建议',
    experienceLevel: '0-3个月',
    characteristics: [
      '资金有限，需要控制试错成本',
      '缺乏经验，需要简单易执行的建议',
      '追求快速出单，建立信心',
      '对复杂数据分析不熟悉',
    ],
    icon: '🌱',
  },
  growing: {
    id: 'growing',
    name: '成长卖家',
    description: '已有一定经验，正在扩大规模，需要平衡风险和增长',
    experienceLevel: '3-12个月',
    characteristics: [
      '有一定资金基础，可以承担中等风险',
      '已掌握基本运营技能',
      '希望找到差异化机会',
      '开始关注利润率和复购',
    ],
    icon: '🌿',
  },
  mature: {
    id: 'mature',
    name: '成熟卖家',
    description: '经验丰富，追求稳定利润和规模化运营',
    experienceLevel: '12个月+',
    characteristics: [
      '资金充裕，可以承担高风险高回报项目',
      '有完整的供应链和运营团队',
      '追求利润最大化和品牌建设',
      '能够处理复杂的选品策略',
    ],
    icon: '🌳',
  },
};

// ============ 用户目标类型 ============

/**
 * 用户目标类型
 */
export type UserGoal = 'quick_scale' | 'stable_profit' | 'test_product' | 'brand_building';

/**
 * 用户目标详情
 */
export interface GoalDetails {
  id: UserGoal;
  name: string;
  description: string;
  icon: string;
  suitableFor: UserPersona[];
}

/**
 * 用户目标定义
 */
export const USER_GOALS: Record<UserGoal, GoalDetails> = {
  quick_scale: {
    id: 'quick_scale',
    name: '快速起量',
    description: '追求短期内销量爆发，愿意牺牲部分利润换取市场份额',
    icon: '🚀',
    suitableFor: ['newbie', 'growing'],
  },
  stable_profit: {
    id: 'stable_profit',
    name: '稳定利润',
    description: '追求可持续的利润率，注重长期稳定收益',
    icon: '💰',
    suitableFor: ['growing', 'mature'],
  },
  test_product: {
    id: 'test_product',
    name: '测试新品',
    description: '小批量测试市场反应，收集数据验证产品潜力',
    icon: '🧪',
    suitableFor: ['newbie', 'growing', 'mature'],
  },
  brand_building: {
    id: 'brand_building',
    name: '品牌建设',
    description: '打造自有品牌，追求长期品牌价值和客户忠诚度',
    icon: '🏆',
    suitableFor: ['mature'],
  },
};

// ============ 预算和风险偏好 ============

/**
 * 预算范围
 */
export type BudgetRange = 'low' | 'medium' | 'high';

export const BUDGET_RANGES: Record<BudgetRange, { label: string; amount: string; icon: string }> = {
  low: { label: '低预算', amount: '< $1,000', icon: '💵' },
  medium: { label: '中等预算', amount: '$1,000 - $10,000', icon: '💵💵' },
  high: { label: '高预算', amount: '> $10,000', icon: '💵💵💵' },
};

/**
 * 风险偏好
 */
export type RiskTolerance = 'conservative' | 'moderate' | 'aggressive';

export const RISK_TOLERANCES: Record<RiskTolerance, { label: string; description: string; icon: string }> = {
  conservative: {
    label: '保守型',
    description: '优先保障本金安全，接受较低回报',
    icon: '🛡️',
  },
  moderate: {
    label: '稳健型',
    description: '平衡风险和收益，追求稳定增长',
    icon: '⚖️',
  },
  aggressive: {
    label: '进取型',
    description: '愿意承担高风险，追求高回报',
    icon: '⚡',
  },
};

// ============ 用户意图主接口 ============

/**
 * 用户意图状态
 */
export interface UserIntent {
  // 核心画像
  persona: UserPersona;

  // 目标选择（可多选）
  goals: UserGoal[];

  // 预算范围
  budget: BudgetRange;

  // 风险偏好
  riskTolerance: RiskTolerance;

  // 类目偏好（可选）
  categoryPreferences: string[];

  // 国家/地区偏好（可选）
  countryPreferences: string[];

  // 价格区间偏好（可选）
  priceRangePreference?: {
    min: number;
    max: number;
    currency: string;
  };

  // 创建时间
  createdAt: string;

  // 最后更新时间
  updatedAt: string;
}

/**
 * 用户意图采集表单数据
 */
export interface UserIntentFormData {
  persona: UserPersona | null;
  goals: UserGoal[];
  budget: BudgetRange;
  riskTolerance: RiskTolerance;
  categoryPreferences: string[];
  countryPreferences: string[];
}

// ============ 动态评分权重 ============

/**
 * 八维度权重配置
 */
export interface ScoringWeights {
  socialBuzz: number;           // 社交爆火 (默认25%)
  priceArbitrage: number;       // 价差套利 (默认20%)
  marketValidation: number;     // 市场验证 (默认15%)
  visualTrendMatch: number;     // 视觉趋势匹配 (默认10%)
  videoEngagement: number;      // 视频互动 (默认10%)
  priceCompetitiveness: number; // 价格竞争力 (默认10%)
  growthPotential: number;      // 增长潜力 (默认5%)
  reviewQuality: number;        // 评价质量 (默认5%)
}

/**
 * 默认权重（标准配置）
 */
export const DEFAULT_WEIGHTS: ScoringWeights = {
  socialBuzz: 0.25,
  priceArbitrage: 0.20,
  marketValidation: 0.15,
  visualTrendMatch: 0.10,
  videoEngagement: 0.10,
  priceCompetitiveness: 0.10,
  growthPotential: 0.05,
  reviewQuality: 0.05,
};

/**
 * 基于用户画像的动态权重配置
 */
export const PERSONA_WEIGHTS: Record<UserPersona, Partial<ScoringWeights>> = {
  newbie: {
    // 新手：降低竞争难度权重，提高增长趋势权重
    socialBuzz: 0.30,        // 提高社交爆火（容易跟风）
    priceArbitrage: 0.15,    // 降低价差套利（资金有限）
    marketValidation: 0.10,  // 降低市场验证（看不懂）
    visualTrendMatch: 0.15,  // 提高视觉趋势（简单直观）
    videoEngagement: 0.15,   // 提高视频互动（容易模仿）
    priceCompetitiveness: 0.05, // 降低价格竞争（打不过）
    growthPotential: 0.10,   // 提高增长潜力（追求快）
    reviewQuality: 0.00,     // 降低评价质量（不关注）
  },
  growing: {
    // 成长卖家：平衡配置
    socialBuzz: 0.25,
    priceArbitrage: 0.20,
    marketValidation: 0.15,
    visualTrendMatch: 0.10,
    videoEngagement: 0.10,
    priceCompetitiveness: 0.10,
    growthPotential: 0.05,
    reviewQuality: 0.05,
  },
  mature: {
    // 成熟卖家：提高利润率和市场验证权重
    socialBuzz: 0.20,        // 降低社交爆火（不跟风）
    priceArbitrage: 0.25,    // 提高价差套利（有资金）
    marketValidation: 0.20,  // 提高市场验证（看得懂）
    visualTrendMatch: 0.05,  // 降低视觉趋势（不依赖）
    videoEngagement: 0.05,   // 降低视频互动（有团队）
    priceCompetitiveness: 0.15, // 提高价格竞争（有优势）
    growthPotential: 0.05,   // 保持增长潜力
    reviewQuality: 0.05,     // 保持评价质量
  },
};

/**
 * 基于用户目标的权重调整
 */
export const GOAL_WEIGHT_ADJUSTMENTS: Record<UserGoal, Partial<ScoringWeights>> = {
  quick_scale: {
    // 快速起量：关注增长和社交热度
    socialBuzz: 0.35,
    growthPotential: 0.15,
    videoEngagement: 0.15,
  },
  stable_profit: {
    // 稳定利润：关注市场和价格
    marketValidation: 0.25,
    priceArbitrage: 0.25,
    priceCompetitiveness: 0.15,
  },
  test_product: {
    // 测试新品：关注风险和验证
    marketValidation: 0.20,
    reviewQuality: 0.15,
    priceArbitrage: 0.15,
  },
  brand_building: {
    // 品牌建设：关注评价和视觉
    reviewQuality: 0.20,
    visualTrendMatch: 0.20,
    socialBuzz: 0.20,
  },
};

// ============ 推荐解释类型 ============

/**
 * 推荐理由类型
 */
export interface RecommendationReason {
  // 推荐维度
  dimension: string;

  // 推荐原因
  reason: string;

  // 具体数值
  value: string;

  // 重要性（高/中/低）
  importance: 'high' | 'medium' | 'low';
}

/**
 * 个性化推荐结果
 */
export interface PersonalizedRecommendation {
  // 商品ID
  productId: string;

  // 调整后的评分
  adjustedScore: number;

  // 原始评分
  originalScore: number;

  // 评分调整原因
  scoreAdjustmentReason: string;

  // 推荐理由列表
  reasons: RecommendationReason[];

  // 适合的用户画像
  suitableFor: UserPersona[];

  // 匹配的目标
  matchingGoals: UserGoal[];

  // 行动建议
  actionItems: string[];
}

// ============ 本地存储键 ============

export const USER_INTENT_STORAGE_KEY = 'tiktok_user_intent_v1';

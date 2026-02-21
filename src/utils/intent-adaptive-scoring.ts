/**
 * 意图自适应评分系统
 * Phase 1: 用户意图识别系统 - 基础层
 *
 * 基于用户意图动态调整评分权重和结果
 */

import type {
  UserPersona,
  UserGoal,
  RiskTolerance,
  ScoringWeights,
  DEFAULT_WEIGHTS,
  PERSONA_WEIGHTS,
  GOAL_WEIGHT_ADJUSTMENTS,
  PersonalizedRecommendation,
  RecommendationReason,
  UserIntent,
} from '@/types/user-intent';
import type { ScoredProduct, ProductScores } from '@/lib/v4.0/ScoringEngine';

// ============ 权重计算 ============

/**
 * 计算动态评分权重
 * 基于用户画像、目标和风险偏好
 */
export function calculateDynamicWeights(
  persona: UserPersona,
  goals: UserGoal[],
  riskTolerance: RiskTolerance
): ScoringWeights {
  // 1. 从默认权重开始
  let weights = { ...DEFAULT_WEIGHTS };

  // 2. 应用用户画像权重
  const personaWeights = PERSONA_WEIGHTS[persona];
  if (personaWeights) {
    weights = mergeWeights(weights, personaWeights);
  }

  // 3. 应用目标权重调整
  for (const goal of goals) {
    const goalAdjustment = GOAL_WEIGHT_ADJUSTMENTS[goal];
    if (goalAdjustment) {
      weights = mergeWeights(weights, goalAdjustment, 0.3);
    }
  }

  // 4. 应用风险偏好调整
  weights = applyRiskTolerance(weights, riskTolerance);

  // 5. 归一化权重
  weights = normalizeWeights(weights);

  return weights;
}

/**
 * 合并权重配置
 */
function mergeWeights(
  base: ScoringWeights,
  override: Partial<ScoringWeights>,
  influence: number = 1
): ScoringWeights {
  const result = { ...base };

  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined) {
      const baseValue = base[key as keyof ScoringWeights];
      result[key as keyof ScoringWeights] =
        baseValue * (1 - influence) + value * influence;
    }
  }

  return result;
}

/**
 * 应用风险偏好调整
 */
function applyRiskTolerance(
  weights: ScoringWeights,
  riskTolerance: RiskTolerance
): ScoringWeights {
  const result = { ...weights };

  switch (riskTolerance) {
    case 'conservative':
      result.marketValidation *= 1.2;
      result.reviewQuality *= 1.3;
      result.growthPotential *= 0.7;
      result.priceArbitrage *= 0.9;
      break;

    case 'aggressive':
      result.growthPotential *= 1.5;
      result.priceArbitrage *= 1.2;
      result.marketValidation *= 0.8;
      result.reviewQuality *= 0.8;
      break;

    case 'moderate':
    default:
      break;
  }

  return result;
}

/**
 * 归一化权重
 */
function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const values = Object.values(weights);
  const sum = values.reduce((a, b) => a + b, 0);

  if (sum === 0) return weights;

  const result: ScoringWeights = { ...weights };
  for (const key of Object.keys(result)) {
    result[key as keyof ScoringWeights] /= sum;
  }

  return result;
}

// ============ 评分调整 ============

/**
 * 基于意图调整产品评分
 */
export function adjustProductScore(
  product: ScoredProduct,
  intent: UserIntent
): { adjustedScore: number; adjustmentReason: string; reasons: RecommendationReason[] } {
  const weights = calculateDynamicWeights(
    intent.persona,
    intent.goals,
    intent.riskTolerance
  );

  const scores = product.scores;
  const originalScore = scores.totalScore;

  // 计算调整后的评分
  const adjustedScore =
    scores.socialBuzz * weights.socialBuzz +
    scores.priceArbitrage * weights.priceArbitrage +
    scores.marketValidation * weights.marketValidation +
    scores.visualTrendMatch * weights.visualTrendMatch +
    scores.videoEngagement * weights.videoEngagement +
    scores.priceCompetitiveness * weights.priceCompetitiveness +
    scores.growthPotential * weights.growthPotential +
    scores.reviewQuality * weights.reviewQuality;

  // 生成调整原因
  const adjustmentReason = generateAdjustmentReason(
    originalScore,
    adjustedScore,
    intent.persona,
    intent.goals
  );

  // 生成推荐理由
  const reasons = generateRecommendationReasons(product, weights, intent);

  return {
    adjustedScore,
    adjustmentReason,
    reasons,
  };
}

/**
 * 批量调整产品评分
 */
export function adjustProductScores(
  products: ScoredProduct[],
  intent: UserIntent
): Map<string, { adjustedScore: number; adjustmentReason: string; reasons: RecommendationReason[] }> {
  const result = new Map();

  for (const product of products) {
    const adjustment = adjustProductScore(product, intent);
    result.set(product.id, adjustment);
  }

  return result;
}

// ============ 推荐理由生成 ============

/**
 * 生成评分调整原因
 */
function generateAdjustmentReason(
  originalScore: number,
  adjustedScore: number,
  persona: UserPersona,
  goals: UserGoal[]
): string {
  const diff = adjustedScore - originalScore;
  const diffPercent = ((diff / originalScore) * 100).toFixed(1);

  const personaNames: Record<UserPersona, string> = {
    newbie: '新手卖家',
    growing: '成长卖家',
    mature: '成熟卖家',
  };

  const goalNames: Record<UserGoal, string> = {
    quick_scale: '快速起量',
    stable_profit: '稳定利润',
    test_product: '测试新品',
    brand_building: '品牌建设',
  };

  let reason = `基于您【${personaNames[persona]}】的身份`;

  if (goals.length > 0) {
    const goalText = goals.map((g) => goalNames[g]).join('、');
    reason += `和【${goalText}】的目标`;
  }

  if (diff > 0) {
    reason += `，该商品评分上调${diffPercent}%（${originalScore.toFixed(1)} → ${adjustedScore.toFixed(1)}），更适合您的需求`;
  } else if (diff < 0) {
    reason += `，该商品评分下调${Math.abs(Number(diffPercent))}%（${originalScore.toFixed(1)} → ${adjustedScore.toFixed(1)}），建议谨慎考虑`;
  } else {
    reason += `，该商品评分保持不变（${originalScore.toFixed(1)}），符合您的需求特征`;
  }

  return reason;
}

/**
 * 生成推荐理由
 */
function generateRecommendationReasons(
  product: ScoredProduct,
  weights: ScoringWeights,
  intent: UserIntent
): RecommendationReason[] {
  const reasons: RecommendationReason[] = [];
  const scores = product.scores;

  // 维度名称映射
  const dimensionNames: Record<keyof ProductScores, string> = {
    productId: '商品ID',
    socialBuzz: '社交爆火度',
    priceArbitrage: '价差套利空间',
    marketValidation: '市场验证度',
    visualTrendMatch: '视觉趋势匹配',
    videoEngagement: '视频互动率',
    priceCompetitiveness: '价格竞争力',
    growthPotential: '增长潜力',
    reviewQuality: '评价质量',
    totalScore: '综合评分',
  };

  // 1. 找出权重最高的维度
  const sortedWeights = Object.entries(weights)
    .filter(([key]) => key !== 'productId' && key !== 'totalScore')
    .sort((a, b) => b[1] - a[1]);

  // 2. 为高权重且得分高的维度生成推荐理由
  for (const [dimension, weight] of sortedWeights.slice(0, 3)) {
    const score = scores[dimension as keyof ProductScores] as number;

    if (score >= 70) {
      reasons.push({
        dimension: dimensionNames[dimension as keyof ProductScores],
        reason: getHighScoreReason(dimension, intent.persona),
        value: `${score.toFixed(1)}分`,
        importance: 'high',
      });
    } else if (score >= 50) {
      reasons.push({
        dimension: dimensionNames[dimension as keyof ProductScores],
        reason: getMediumScoreReason(dimension),
        value: `${score.toFixed(1)}分`,
        importance: 'medium',
      });
    }
  }

  // 3. 根据用户目标添加特定理由
  for (const goal of intent.goals) {
    const goalReason = getGoalSpecificReason(product, goal);
    if (goalReason) {
      reasons.push(goalReason);
    }
  }

  // 4. 根据商机分层添加理由
  if (product.opportunityLayer) {
    const opportunityReason = getOpportunityReason(product);
    if (opportunityReason) {
      reasons.push(opportunityReason);
    }
  }

  return reasons;
}

/**
 * 获取高分维度的原因
 */
function getHighScoreReason(dimension: string, persona: UserPersona): string {
  const reasons: Record<string, Record<UserPersona, string>> = {
    socialBuzz: {
      newbie: '该商品社交热度高，容易跟风出单，适合新手快速建立信心',
      growing: '社交热度高意味着有现成的内容模板可以参考',
      mature: '社交热度高说明市场教育成本低，可以快速切入',
    },
    priceArbitrage: {
      newbie: '有一定的价差空间，但建议小批量测试',
      growing: '价差空间适中，可以获取合理利润',
      mature: '价差空间大，有充足的利润空间进行规模化运营',
    },
    marketValidation: {
      newbie: '市场已有验证，风险相对较低',
      growing: '市场验证度高，说明有稳定需求',
      mature: '市场验证充分，可以进行大规模投入',
    },
    visualTrendMatch: {
      newbie: '视觉表现好，容易制作吸引人的内容',
      growing: '符合视觉趋势，内容制作有优势',
      mature: '视觉表现优秀，有利于品牌建设',
    },
    videoEngagement: {
      newbie: '视频互动好，有现成的成功案例可以参考',
      growing: '视频表现良好，可以借鉴成功模式',
      mature: '视频互动优秀，适合进行视频营销投入',
    },
    priceCompetitiveness: {
      newbie: '价格有竞争力，容易获得初期订单',
      growing: '价格竞争力强，有利于获取市场份额',
      mature: '价格优势明显，可以进行价格竞争',
    },
    growthPotential: {
      newbie: '增长潜力大，有机会获得超额回报',
      growing: '增长趋势良好，适合中期布局',
      mature: '增长潜力大，值得长期投入',
    },
    reviewQuality: {
      newbie: '评价质量好，客户满意度高',
      growing: '评价质量良好，有利于建立口碑',
      mature: '评价质量优秀，有利于品牌建设',
    },
  };

  return reasons[dimension]?.[persona] || `该商品${dimension}表现优秀`;
}

/**
 * 获取中等分维度的原因
 */
function getMediumScoreReason(dimension: string): string {
  const reasons: Record<string, string> = {
    socialBuzz: '社交热度适中，有一定市场关注度',
    priceArbitrage: '有一定的价差空间',
    marketValidation: '市场有一定验证，但数据有限',
    visualTrendMatch: '视觉表现尚可',
    videoEngagement: '视频互动一般',
    priceCompetitiveness: '价格竞争力一般',
    growthPotential: '增长潜力一般',
    reviewQuality: '评价质量尚可',
  };

  return reasons[dimension] || `该商品${dimension}表现中等`;
}

/**
 * 获取目标特定的推荐理由
 */
function getGoalSpecificReason(
  product: ScoredProduct,
  goal: UserGoal
): RecommendationReason | null {
  const scores = product.scores;

  switch (goal) {
    case 'quick_scale':
      if (scores.growthPotential >= 60 && scores.socialBuzz >= 60) {
        return {
          dimension: '快速起量',
          reason: '该商品增长潜力大且社交热度高，符合快速起量的目标',
          value: `增长率${scores.growthPotential.toFixed(0)}%+热度${scores.socialBuzz.toFixed(0)}分`,
          importance: 'high',
        };
      }
      break;

    case 'stable_profit':
      if (scores.marketValidation >= 60 && scores.priceArbitrage >= 60) {
        return {
          dimension: '稳定利润',
          reason: '市场验证充分且有套利空间，适合追求稳定利润',
          value: `验证度${scores.marketValidation.toFixed(0)}分+套利${scores.priceArbitrage.toFixed(0)}分`,
          importance: 'high',
        };
      }
      break;

    case 'test_product':
      if (scores.totalScore >= 50 && scores.totalScore <= 75) {
        return {
          dimension: '测试新品',
          reason: '评分中等，有潜力但风险可控，适合小批量测试',
          value: `评分${scores.totalScore.toFixed(1)}分`,
          importance: 'medium',
        };
      }
      break;

    case 'brand_building':
      if (scores.reviewQuality >= 60 && scores.visualTrendMatch >= 60) {
        return {
          dimension: '品牌建设',
          reason: '评价质量好且视觉表现优秀，有利于品牌建设',
          value: `评价${scores.reviewQuality.toFixed(0)}分+视觉${scores.visualTrendMatch.toFixed(0)}分`,
          importance: 'high',
        };
      }
      break;
  }

  return null;
}

/**
 * 获取商机分层理由
 */
function getOpportunityReason(product: ScoredProduct): RecommendationReason | null {
  const layer = product.opportunityLayer;
  if (!layer) return null;

  const opportunityNames: Record<string, string> = {
    dark_horse: '黑马机会',
    blue_ocean: '蓝海机会',
    red_ocean: '红海市场',
    live_driven: '直播驱动',
  };

  const opportunityReasons: Record<string, string> = {
    dark_horse: '高增长、低竞争的黑马机会，值得重点关注',
    blue_ocean: '低竞争、高评分的蓝海市场，进入门槛低',
    red_ocean: '高销量但竞争激烈的红海市场，需要差异化策略',
    live_driven: '直播带货占比高，适合直播运营能力强者',
  };

  return {
    dimension: opportunityNames[layer.opportunityType] || '商机类型',
    reason: layer.reasoning || opportunityReasons[layer.opportunityType] || '',
    value: `置信度${layer.confidence}%`,
    importance: layer.confidence >= 70 ? 'high' : layer.confidence >= 50 ? 'medium' : 'low',
  };
}

// ============ 个性化推荐 ============

/**
 * 生成个性化推荐
 */
export function generatePersonalizedRecommendation(
  product: ScoredProduct,
  intent: UserIntent
): PersonalizedRecommendation {
  const { adjustedScore, adjustmentReason, reasons } = adjustProductScore(product, intent);

  // 判断是否适合当前用户
  const suitableFor = getSuitablePersonas(product);
  const matchingGoals = getMatchingGoals(product, intent.goals);

  // 生成行动建议
  const actionItems = generateActionItems(product, intent);

  return {
    productId: product.id,
    adjustedScore,
    originalScore: product.scores.totalScore,
    scoreAdjustmentReason: adjustmentReason,
    reasons,
    suitableFor,
    matchingGoals,
    actionItems,
  };
}

/**
 * 获取适合的用户画像
 */
function getSuitablePersonas(product: ScoredProduct): UserPersona[] {
  const scores = product.scores;
  const suitable: UserPersona[] = [];

  // 新手适合：社交热度高、市场验证、增长潜力
  if (scores.socialBuzz >= 60 && scores.marketValidation >= 50) {
    suitable.push('newbie');
  }

  // 成长卖家适合：各项指标均衡
  if (scores.totalScore >= 60) {
    suitable.push('growing');
  }

  // 成熟卖家适合：价差套利、市场验证
  if (scores.priceArbitrage >= 60 && scores.marketValidation >= 60) {
    suitable.push('mature');
  }

  return suitable;
}

/**
 * 获取匹配的目标
 */
function getMatchingGoals(product: ScoredProduct, userGoals: UserGoal[]): UserGoal[] {
  const scores = product.scores;
  const matching: UserGoal[] = [];

  for (const goal of userGoals) {
    switch (goal) {
      case 'quick_scale':
        if (scores.growthPotential >= 60 && scores.socialBuzz >= 60) {
          matching.push(goal);
        }
        break;
      case 'stable_profit':
        if (scores.marketValidation >= 60 && scores.priceArbitrage >= 60) {
          matching.push(goal);
        }
        break;
      case 'test_product':
        if (scores.totalScore >= 50 && scores.totalScore <= 75) {
          matching.push(goal);
        }
        break;
      case 'brand_building':
        if (scores.reviewQuality >= 60 && scores.visualTrendMatch >= 60) {
          matching.push(goal);
        }
        break;
    }
  }

  return matching;
}

/**
 * 生成行动建议
 */
function generateActionItems(product: ScoredProduct, intent: UserIntent): string[] {
  const actions: string[] = [];
  const layer = product.opportunityLayer;

  // 基于商机类型的建议
  if (layer) {
    actions.push(...layer.actionItems);
  }

  // 基于用户画像的建议
  switch (intent.persona) {
    case 'newbie':
      actions.push('建议小批量测试（10-20件），验证市场反应');
      actions.push('参考同类商品的成功视频内容，降低内容制作门槛');
      break;
    case 'growing':
      actions.push('中等批量采购（50-100件），平衡风险和机会');
      actions.push('制定差异化营销策略，突出商品优势');
      break;
    case 'mature':
      actions.push('可以大规模投入，建立供应链优势');
      actions.push('考虑品牌化运营，提升长期价值');
      break;
  }

  // 基于目标的建议
  for (const goal of intent.goals) {
    switch (goal) {
      case 'quick_scale':
        actions.push('快速跟进热门内容趋势，抢占流量红利');
        break;
      case 'stable_profit':
        actions.push('优化供应链成本，确保稳定利润率');
        break;
      case 'test_product':
        actions.push('设置明确的测试指标（点击率、转化率）');
        break;
      case 'brand_building':
        actions.push('注重客户体验，积累品牌口碑');
        break;
    }
  }

  return [...new Set(actions)]; // 去重
}

// ============ 导出 ============

export {
  mergeWeights,
  applyRiskTolerance,
  normalizeWeights,
  generateAdjustmentReason,
  generateRecommendationReasons,
};

/**
 * 叙事生成器
 * Phase 2: 决策叙事引擎 - 核心层
 *
 * 基于商品特征和用户意图，生成个性化推荐语和故事
 */

import type { ScoredProduct, OpportunityType } from '@/lib/v4.0/ScoringEngine';
import type {
  UserIntent,
  UserPersona,
  UserGoal,
  RecommendationReason,
} from '@/types/user-intent';
import { adjustProductScore, generatePersonalizedRecommendation } from './intent-adaptive-scoring';

// ============ 叙事模板 ============

/**
 * 叙事模板配置
 */
interface NarrativeTemplate {
  condition: (product: ScoredProduct, intent: UserIntent) => boolean;
  priority: number;
  generate: (product: ScoredProduct, intent: UserIntent, score: number) => string;
}

/**
 * 开场白模板
 */
const OPENING_TEMPLATES: Record<UserPersona, string[]> = {
  newbie: [
    '这是一个适合新手的低风险机会',
    '作为新手，您可以重点关注这个商品',
    '这个商品符合您快速起量的目标',
  ],
  growing: [
    '这是一个值得关注的机会',
    '基于您的经验，这个商品有不错的潜力',
    '这个商品符合您当前的发展阶段',
  ],
  mature: [
    '这是一个高质量的机会',
    '基于您的专业经验，这个商品值得深入分析',
    '这个商品符合您的运营策略',
  ],
};

/**
 * 评分描述模板
 */
const SCORE_TEMPLATES = {
  excellent: {
    range: [80, 100],
    newbie: ['评分高达{score}分，是非常优质的机会', '综合评分{score}分，强烈推荐'],
    growing: ['评分{score}分，属于优质机会', '综合表现{score}分，值得重点关注'],
    mature: ['评分{score}分，符合高标准要求', '综合评分{score}分，质量上乘'],
  },
  good: {
    range: [60, 80],
    newbie: ['评分{score}分，是不错的机会', '综合评分{score}分，可以考虑'],
    growing: ['评分{score}分，有一定潜力', '综合表现{score}分，值得关注'],
    mature: ['评分{score}分，符合基本要求', '综合评分{score}分，可以考察'],
  },
  average: {
    range: [40, 60],
    newbie: ['评分{score}分，可以小批量测试', '综合评分{score}分，建议谨慎'],
    growing: ['评分{score}分，需要进一步观察', '综合表现{score}分，风险中等'],
    mature: ['评分{score}分，建议深入调研', '综合评分{score}分，需要更多信息'],
  },
  poor: {
    range: [0, 40],
    newbie: ['评分{score}分，建议谨慎考虑', '综合评分{score}分，风险较高'],
    growing: ['评分{score}分，不建议优先考虑', '综合表现{score}分，需要谨慎'],
    mature: ['评分{score}分，不符合基本要求', '综合评分{score}分，建议放弃'],
  },
};

/**
 * 商机类型叙事模板
 */
const OPPORTUNITY_TEMPLATES: Record<OpportunityType, Record<UserPersona, string[]>> = {
  dark_horse: {
    newbie: [
      '这是一个【黑马机会】：高增长、低竞争，非常适合新手快速建立信心',
      '【黑马机会】意味着竞争小、增长快，新手也能轻松入场',
    ],
    growing: [
      '这是一个【黑马机会】：高增长潜力、竞争度低，是扩张的好时机',
      '【黑马机会】代表市场尚未被充分开发，有先发优势',
    ],
    mature: [
      '这是一个【黑马机会】：高增长、低竞争，适合快速占领市场',
      '【黑马机会】意味着可以建立先发优势，形成壁垒',
    ],
  },
  blue_ocean: {
    newbie: [
      '这是一个【蓝海机会】：低竞争、高评分，是理想的入门选择',
      '【蓝海机会】意味着竞争小、口碑好，新手容易成功',
    ],
    growing: [
      '这是一个【蓝海机会】：竞争度低、市场验证好，适合稳步发展',
      '【蓝海机会】代表市场教育成本低，容易获得客户认可',
    ],
    mature: [
      '这是一个【蓝海市场】：竞争度低、市场验证充分，适合规模化',
      '【蓝海市场】意味着可以建立品牌优势，长期获利',
    ],
  },
  red_ocean: {
    newbie: [
      '这是一个【红海市场】：销量高但竞争激烈，新手需要谨慎',
      '【红海市场】意味着机会大但竞争激烈，建议有准备后再进入',
    ],
    growing: [
      '这是一个【红海市场】：销量高、竞争激烈，需要差异化策略',
      '【红海市场】代表市场成熟，需要找到独特卖点才能成功',
    ],
    mature: [
      '这是一个【红海市场】：销量高、竞争激烈，适合有实力的玩家',
      '【红海市场】意味着市场成熟，需要强大的供应链和运营能力',
    ],
  },
  live_driven: {
    newbie: [
      '这是一个【直播驱动】的机会：直播带货占比高，适合有直播能力的卖家',
      '【直播驱动】意味着可以通过直播快速起量，但需要直播技能',
    ],
    growing: [
      '这是一个【直播驱动】的机会：直播带货效果好，可以加大直播投入',
      '【直播驱动】代表直播是主要销售渠道，适合直播运营',
    ],
    mature: [
      '这是一个【直播驱动】的机会：直播带货占比高，适合直播团队运作',
      '【直播驱动】意味着需要专业的直播团队，但回报也更高',
    ],
  },
};

/**
 * 目标匹配叙事模板
 */
const GOAL_TEMPLATES: Record<UserGoal, string[]> = {
  quick_scale: [
    '该商品增长率达{growthRate}%，符合您快速起量的目标',
    '社交热度高，容易跟风出单，适合快速起量',
    '市场热度正在上升，是快速切入的好时机',
  ],
  stable_profit: [
    '市场验证度高，有稳定的客户基础，适合追求稳定利润',
    '价差空间大，可以获取合理的利润空间',
    '评价质量好，有利于长期口碑积累',
  ],
  test_product: [
    '评分适中，有潜力但风险可控，适合小批量测试',
    '市场数据有限，建议先小批量验证',
    '竞争度适中，是测试市场反应的好机会',
  ],
  brand_building: [
    '评价质量好，有利于品牌建设',
    '视觉表现优秀，适合打造品牌形象',
    '市场认可度高，是品牌建设的好选择',
  ],
};

/**
 * 维度亮点模板
 */
const DIMENSION_HIGHLIGHT_TEMPLATES: Record<string, Record<UserPersona, string[]>> = {
  socialBuzz: {
    newbie: ['社交热度高，容易跟风出单', '已有成功案例，可以模仿学习'],
    growing: ['社交热度高，有现成的内容模板', '市场关注度高，容易获取流量'],
    mature: ['社交热度高，市场教育成本低', '已有成功案例，可以快速复制'],
  },
  priceArbitrage: {
    newbie: ['有一定的价差空间', '价格优势明显，容易获得订单'],
    growing: ['价差空间适中，可以获取合理利润', '价格竞争力强'],
    mature: ['价差空间大，有充足的利润空间', '可以进行规模化套利'],
  },
  marketValidation: {
    newbie: ['市场已有验证，风险相对较低', '有稳定的客户基础'],
    growing: ['市场验证度高，说明有稳定需求', '客户认可度高'],
    mature: ['市场验证充分，可以进行大规模投入', '有稳定的销售渠道'],
  },
  visualTrendMatch: {
    newbie: ['视觉表现好，容易制作吸引人的内容', '符合当前视觉趋势'],
    growing: ['符合视觉趋势，内容制作有优势', '视觉表现良好'],
    mature: ['视觉表现优秀，有利于品牌建设', '符合高端市场审美'],
  },
  videoEngagement: {
    newbie: ['视频互动好，有现成的成功案例', '容易制作爆款视频'],
    growing: ['视频表现良好，可以借鉴成功模式', '视频互动率高'],
    mature: ['视频互动优秀，适合视频营销投入', '有成熟的视频运营空间'],
  },
  growthPotential: {
    newbie: ['增长潜力大，有机会获得超额回报', '正处于上升期'],
    growing: ['增长趋势良好，适合中期布局', '有持续增长的潜力'],
    mature: ['增长潜力大，值得长期投入', '市场空间还在扩大'],
  },
};

/**
 * 行动建议模板
 */
const ACTION_TEMPLATES: Record<UserPersona, string[]> = {
  newbie: [
    '建议小批量测试（10-20件），验证市场反应',
    '参考同类商品的成功视频内容',
    '关注竞品动态，及时调整策略',
  ],
  growing: [
    '中等批量采购（50-100件），平衡风险和机会',
    '制定差异化营销策略',
    '建立稳定的供应链关系',
  ],
  mature: [
    '可以大规模投入，建立供应链优势',
    '考虑品牌化运营',
    '建立长期竞争优势',
  ],
};

// ============ 核心生成函数 ============

/**
 * 生成完整的产品推荐叙事
 */
export function generateProductNarrative(
  product: ScoredProduct,
  intent: UserIntent
): {
  title: string;
  opening: string;
  scoreDescription: string;
  opportunityDescription: string;
  goalMatchDescription: string;
  highlights: string[];
  actionItems: string[];
  fullStory: string;
} {
  // 1. 获取调整后的评分
  const { adjustedScore } = adjustProductScore(product, intent);

  // 2. 生成各部分叙事
  const title = generateTitle(product, intent, adjustedScore);
  const opening = generateOpening(intent);
  const scoreDescription = generateScoreDescription(adjustedScore, intent.persona);
  const opportunityDescription = generateOpportunityDescription(product, intent);
  const goalMatchDescription = generateGoalMatchDescription(product, intent);
  const highlights = generateHighlights(product, intent);
  const actionItems = generateActionItems(intent);

  // 3. 组装完整故事
  const fullStory = [
    opening,
    scoreDescription,
    opportunityDescription,
    goalMatchDescription,
    ...highlights.slice(0, 2),
    '建议行动：',
    ...actionItems.slice(0, 2),
  ].join('。');

  return {
    title,
    opening,
    scoreDescription,
    opportunityDescription,
    goalMatchDescription,
    highlights,
    actionItems,
    fullStory,
  };
}

/**
 * 生成标题
 */
function generateTitle(
  product: ScoredProduct,
  intent: UserIntent,
  adjustedScore: number
): string {
  const layer = product.opportunityLayer;
  const opportunityNames: Record<OpportunityType, string> = {
    dark_horse: '黑马机会',
    blue_ocean: '蓝海机会',
    red_ocean: '红海市场',
    live_driven: '直播驱动',
  };

  let title = '';

  // 根据评分等级
  if (adjustedScore >= 80) {
    title = '【强烈推荐】';
  } else if (adjustedScore >= 60) {
    title = '【值得关注】';
  } else if (adjustedScore >= 40) {
    title = '【可以考虑】';
  } else {
    title = '【谨慎评估】';
  }

  // 添加商机类型
  if (layer) {
    title += opportunityNames[layer.opportunityType] + '：';
  }

  // 添加商品标题（截断）
  const shortTitle = product.title.length > 20
    ? product.title.substring(0, 20) + '...'
    : product.title;
  title += shortTitle;

  return title;
}

/**
 * 生成开场白
 */
function generateOpening(intent: UserIntent): string {
  const templates = OPENING_TEMPLATES[intent.persona];
  return templates[Math.floor(Math.random() * templates.length)];
}

/**
 * 生成评分描述
 */
function generateScoreDescription(score: number, persona: UserPersona): string {
  let templateGroup;

  if (score >= 80) {
    templateGroup = SCORE_TEMPLATES.excellent;
  } else if (score >= 60) {
    templateGroup = SCORE_TEMPLATES.good;
  } else if (score >= 40) {
    templateGroup = SCORE_TEMPLATES.average;
  } else {
    templateGroup = SCORE_TEMPLATES.poor;
  }

  const templates = templateGroup[persona];
  const template = templates[Math.floor(Math.random() * templates.length)];

  return template.replace('{score}', score.toFixed(1));
}

/**
 * 生成商机描述
 */
function generateOpportunityDescription(
  product: ScoredProduct,
  intent: UserIntent
): string {
  const layer = product.opportunityLayer;
  if (!layer) return '';

  const templates = OPPORTUNITY_TEMPLATES[layer.opportunityType][intent.persona];
  return templates[Math.floor(Math.random() * templates.length)];
}

/**
 * 生成目标匹配描述
 */
function generateGoalMatchDescription(
  product: ScoredProduct,
  intent: UserIntent
): string {
  if (intent.goals.length === 0) return '';

  // 选择最匹配的目标
  const scores = product.scores;
  let bestGoal: UserGoal | null = null;
  let bestScore = -1;

  for (const goal of intent.goals) {
    let score = 0;
    switch (goal) {
      case 'quick_scale':
        score = scores.growthPotential + scores.socialBuzz;
        break;
      case 'stable_profit':
        score = scores.marketValidation + scores.priceArbitrage;
        break;
      case 'test_product':
        score = scores.totalScore;
        break;
      case 'brand_building':
        score = scores.reviewQuality + scores.visualTrendMatch;
        break;
    }

    if (score > bestScore) {
      bestScore = score;
      bestGoal = goal;
    }
  }

  if (!bestGoal) return '';

  const templates = GOAL_TEMPLATES[bestGoal];
  let template = templates[Math.floor(Math.random() * templates.length)];

  // 替换变量
  template = template.replace(
    '{growthRate}',
    scores.growthPotential.toFixed(0)
  );

  return template;
}

/**
 * 生成亮点描述
 */
function generateHighlights(product: ScoredProduct, intent: UserIntent): string[] {
  const highlights: string[] = [];
  const scores = product.scores;

  // 找出得分最高的3个维度
  const dimensions: [string, number][] = [
    ['socialBuzz', scores.socialBuzz],
    ['priceArbitrage', scores.priceArbitrage],
    ['marketValidation', scores.marketValidation],
    ['visualTrendMatch', scores.visualTrendMatch],
    ['videoEngagement', scores.videoEngagement],
    ['growthPotential', scores.growthPotential],
    ['reviewQuality', scores.reviewQuality],
  ];

  const sortedDimensions = dimensions
    .filter(([_, score]) => score >= 60)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  for (const [dimension, score] of sortedDimensions) {
    const templates = DIMENSION_HIGHLIGHT_TEMPLATES[dimension]?.[intent.persona];
    if (templates) {
      const template = templates[Math.floor(Math.random() * templates.length)];
      highlights.push(`${template}（${score.toFixed(0)}分）`);
    }
  }

  return highlights;
}

/**
 * 生成行动建议
 */
function generateActionItems(intent: UserIntent): string[] {
  const templates = ACTION_TEMPLATES[intent.persona];
  return [...templates]; // 返回副本
}

// ============ 场景分析 ============

/**
 * 场景分析结果
 */
export interface ScenarioAnalysis {
  scenario: string;
  description: string;
  expectedOutcome: string;
  timeline: string;
  riskLevel: 'low' | 'medium' | 'high';
  confidence: number;
}

/**
 * 生成场景分析
 */
export function generateScenarioAnalysis(
  product: ScoredProduct,
  intent: UserIntent
): ScenarioAnalysis[] {
  const scenarios: ScenarioAnalysis[] = [];
  const scores = product.scores;

  // 场景1：立即入场
  scenarios.push({
    scenario: '立即入场',
    description: '现在就开始采购和销售',
    expectedOutcome: scores.growthPotential >= 60
      ? '有机会抢占先机，获得先发优势'
      : '可以尽早测试市场反应',
    timeline: '1-2周内启动',
    riskLevel: scores.marketValidation >= 60 ? 'medium' : 'high',
    confidence: scores.marketValidation,
  });

  // 场景2：观察等待
  scenarios.push({
    scenario: '观察等待',
    description: '继续观察1-2周，收集更多数据',
    expectedOutcome: scores.growthPotential >= 60
      ? '可能错过最佳入场时机，但风险更低'
      : '可以更准确地判断市场潜力',
    timeline: '2-4周后决定',
    riskLevel: 'low',
    confidence: 50,
  });

  // 场景3：小批量测试
  scenarios.push({
    scenario: '小批量测试',
    description: '先采购少量商品测试市场',
    expectedOutcome: '以较低风险验证市场反应',
    timeline: '1周内启动测试',
    riskLevel: 'low',
    confidence: scores.totalScore,
  });

  // 场景4：放弃观望
  if (scores.totalScore < 50) {
    scenarios.push({
      scenario: '放弃观望',
      description: '暂时不进入，等待更好的机会',
      expectedOutcome: '避免潜在损失，但可能错过机会',
      timeline: '持续观察',
      riskLevel: 'low',
      confidence: 100 - scores.totalScore,
    });
  }

  return scenarios;
}

// ============ 对比分析 ============

/**
 * 生成商品对比叙事
 */
export function generateComparisonNarrative(
  productA: ScoredProduct,
  productB: ScoredProduct,
  intent: UserIntent
): {
  winner: ScoredProduct | null;
  reason: string;
  comparison: string[];
} {
  const { adjustedScore: scoreA } = adjustProductScore(productA, intent);
  const { adjustedScore: scoreB } = adjustProductScore(productB, intent);

  let winner: ScoredProduct | null = null;
  let reason = '';

  if (Math.abs(scoreA - scoreB) < 5) {
    winner = null;
    reason = '两个商品评分接近，各有优势，建议根据具体需求选择';
  } else if (scoreA > scoreB) {
    winner = productA;
    reason = `${productA.title.substring(0, 15)}... 的综合评分更高（${scoreA.toFixed(1)} vs ${scoreB.toFixed(1)}），更适合您的需求`;
  } else {
    winner = productB;
    reason = `${productB.title.substring(0, 15)}... 的综合评分更高（${scoreB.toFixed(1)} vs ${scoreA.toFixed(1)}），更适合您的需求`;
  }

  const comparison = [
    `社交热度：${productA.scores.socialBuzz.toFixed(0)}分 vs ${productB.scores.socialBuzz.toFixed(0)}分`,
    `市场验证：${productA.scores.marketValidation.toFixed(0)}分 vs ${productB.scores.marketValidation.toFixed(0)}分`,
    `增长潜力：${productA.scores.growthPotential.toFixed(0)}分 vs ${productB.scores.growthPotential.toFixed(0)}分`,
    `价差空间：${productA.scores.priceArbitrage.toFixed(0)}分 vs ${productB.scores.priceArbitrage.toFixed(0)}分`,
  ];

  return { winner, reason, comparison };
}

// ============ 导出 ============

export {
  OPENING_TEMPLATES,
  SCORE_TEMPLATES,
  OPPORTUNITY_TEMPLATES,
  GOAL_TEMPLATES,
  DIMENSION_HIGHLIGHT_TEMPLATES,
  ACTION_TEMPLATES,
};

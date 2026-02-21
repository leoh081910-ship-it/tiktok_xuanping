/**
 * TikTok选品系统 v4.0 - 智能伙伴进化版
 * 组件统一导出
 */

// ============ Phase 1: 用户意图识别系统 ============
export { UserPersonaSelector } from './onboarding/UserPersonaSelector';

// ============ Phase 2: 决策叙事引擎 ============
export { OpportunityStoryCard } from './narrative/OpportunityStoryCard';
export { ScenarioAnalysisPanel, ComparisonScenario } from './narrative/ScenarioAnalysis';

// ============ Phase 3: 情感激发系统 ============
export { OpportunityHeatIndicator } from './urgency/OpportunityHeatIndicator';
export { FOMOMessaging } from './urgency/FOMOMessaging';
export { GoalProgressTracker } from './engagement/GoalProgressTracker';

// ============ Phase 4: 社会证明系统 ============
export { TrendingOpportunities } from './social/TrendingOpportunities';
export { SuccessStories } from './social/SuccessStories';

// ============ Phase 5: 行动引导系统 ============
export { ActionChecklist } from './action/ActionChecklist';
export { MarketingAssetGenerator } from './action/MarketingAssetGenerator';
export { PricingStrategy } from './action/PricingStrategy';

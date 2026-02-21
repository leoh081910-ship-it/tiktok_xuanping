/**
 * 用户意图状态管理
 * Phase 1: 用户意图识别系统 - 基础层
 *
 * 管理用户画像、目标、预算、风险偏好等意图数据
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  UserIntent,
  UserPersona,
  UserGoal,
  BudgetRange,
  RiskTolerance,
  UserIntentFormData,
  ScoringWeights,
} from '@/types/user-intent';
import {
  DEFAULT_WEIGHTS,
  PERSONA_WEIGHTS,
  GOAL_WEIGHT_ADJUSTMENTS,
  USER_INTENT_STORAGE_KEY,
} from '@/types/user-intent';

// ============ Store 状态接口 ============

interface UserIntentState extends UserIntent {
  // 是否已完成意图采集
  isOnboardingComplete: boolean;

  // 是否显示引导界面
  showOnboarding: boolean;
}

interface UserIntentActions {
  // 设置用户画像
  setPersona: (persona: UserPersona) => void;

  // 设置目标
  setGoals: (goals: UserGoal[]) => void;
  addGoal: (goal: UserGoal) => void;
  removeGoal: (goal: UserGoal) => void;

  // 设置预算
  setBudget: (budget: BudgetRange) => void;

  // 设置风险偏好
  setRiskTolerance: (riskTolerance: RiskTolerance) => void;

  // 设置类目偏好
  setCategoryPreferences: (categories: string[]) => void;
  addCategoryPreference: (category: string) => void;
  removeCategoryPreference: (category: string) => void;

  // 设置国家偏好
  setCountryPreferences: (countries: string[]) => void;
  addCountryPreference: (country: string) => void;
  removeCountryPreference: (country: string) => void;

  // 批量更新意图
  updateIntent: (intent: Partial<UserIntent>) => void;

  // 从表单数据更新
  updateFromForm: (formData: UserIntentFormData) => void;

  // 完成引导
  completeOnboarding: () => void;

  // 重新显示引导
  showOnboardingAgain: () => void;

  // 重置所有意图
  resetIntent: () => void;

  // 获取动态评分权重
  getDynamicWeights: () => ScoringWeights;

  // 获取推荐解释
  getRecommendationExplanation: () => string;
}

// ============ 初始状态 ============

const initialState: UserIntentState = {
  persona: 'newbie',
  goals: ['quick_scale'],
  budget: 'low',
  riskTolerance: 'conservative',
  categoryPreferences: [],
  countryPreferences: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  isOnboardingComplete: false,
  showOnboarding: true,
};

// ============ Store 创建 ============

export const useUserIntentStore = create<UserIntentState & UserIntentActions>()(
  persist(
    (set, get) => ({
      // ================== 初始状态 ==================
      ...initialState,

      // ================== 用户画像 ==================
      setPersona: (persona) => {
        set((state) => ({
          ...state,
          persona,
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 目标管理 ==================
      setGoals: (goals) => {
        set((state) => ({
          ...state,
          goals,
          updatedAt: new Date().toISOString(),
        }));
      },

      addGoal: (goal) => {
        set((state) => {
          if (state.goals.includes(goal)) return state;
          return {
            ...state,
            goals: [...state.goals, goal],
            updatedAt: new Date().toISOString(),
          };
        });
      },

      removeGoal: (goal) => {
        set((state) => ({
          ...state,
          goals: state.goals.filter((g) => g !== goal),
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 预算管理 ==================
      setBudget: (budget) => {
        set((state) => ({
          ...state,
          budget,
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 风险偏好 ==================
      setRiskTolerance: (riskTolerance) => {
        set((state) => ({
          ...state,
          riskTolerance,
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 类目偏好 ==================
      setCategoryPreferences: (categories) => {
        set((state) => ({
          ...state,
          categoryPreferences: categories,
          updatedAt: new Date().toISOString(),
        }));
      },

      addCategoryPreference: (category) => {
        set((state) => {
          if (state.categoryPreferences.includes(category)) return state;
          return {
            ...state,
            categoryPreferences: [...state.categoryPreferences, category],
            updatedAt: new Date().toISOString(),
          };
        });
      },

      removeCategoryPreference: (category) => {
        set((state) => ({
          ...state,
          categoryPreferences: state.categoryPreferences.filter((c) => c !== category),
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 国家偏好 ==================
      setCountryPreferences: (countries) => {
        set((state) => ({
          ...state,
          countryPreferences: countries,
          updatedAt: new Date().toISOString(),
        }));
      },

      addCountryPreference: (country) => {
        set((state) => {
          if (state.countryPreferences.includes(country)) return state;
          return {
            ...state,
            countryPreferences: [...state.countryPreferences, country],
            updatedAt: new Date().toISOString(),
          };
        });
      },

      removeCountryPreference: (country) => {
        set((state) => ({
          ...state,
          countryPreferences: state.countryPreferences.filter((c) => c !== country),
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 批量更新 ==================
      updateIntent: (intent) => {
        set((state) => ({
          ...state,
          ...intent,
          updatedAt: new Date().toISOString(),
        }));
      },

      updateFromForm: (formData) => {
        set((state) => ({
          ...state,
          persona: formData.persona ?? state.persona,
          goals: formData.goals,
          budget: formData.budget,
          riskTolerance: formData.riskTolerance,
          categoryPreferences: formData.categoryPreferences,
          countryPreferences: formData.countryPreferences,
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 引导状态 ==================
      completeOnboarding: () => {
        set((state) => ({
          ...state,
          isOnboardingComplete: true,
          showOnboarding: false,
          updatedAt: new Date().toISOString(),
        }));
      },

      showOnboardingAgain: () => {
        set((state) => ({
          ...state,
          showOnboarding: true,
          updatedAt: new Date().toISOString(),
        }));
      },

      // ================== 重置 ==================
      resetIntent: () => {
        set({
          ...initialState,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      },

      // ================== 动态权重计算 ==================
      getDynamicWeights: () => {
        const state = get();
        return calculateDynamicWeights(
          state.persona,
          state.goals,
          state.riskTolerance
        );
      },

      // ================== 推荐解释 ==================
      getRecommendationExplanation: () => {
        const state = get();
        return generateRecommendationExplanation(state);
      },
    }),
    {
      name: USER_INTENT_STORAGE_KEY,
      partialize: (state) => ({
        persona: state.persona,
        goals: state.goals,
        budget: state.budget,
        riskTolerance: state.riskTolerance,
        categoryPreferences: state.categoryPreferences,
        countryPreferences: state.countryPreferences,
        createdAt: state.createdAt,
        updatedAt: state.updatedAt,
        isOnboardingComplete: state.isOnboardingComplete,
        showOnboarding: state.showOnboarding,
      }),
    }
  )
);

// ============ 辅助函数 ============

/**
 * 计算动态评分权重
 * 基于用户画像、目标和风险偏好
 */
function calculateDynamicWeights(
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
      weights = mergeWeights(weights, goalAdjustment, 0.3); // 目标权重影响30%
    }
  }

  // 4. 应用风险偏好调整
  weights = applyRiskTolerance(weights, riskTolerance);

  // 5. 归一化权重（确保总和为1）
  weights = normalizeWeights(weights);

  return weights;
}

/**
 * 合并权重配置
 * @param base 基础权重
 * @param override 覆盖权重
 * @param influence 影响程度（0-1）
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
      // 加权平均：base * (1 - influence) + override * influence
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
      // 保守型：提高市场验证和评价质量，降低增长潜力
      result.marketValidation *= 1.2;
      result.reviewQuality *= 1.3;
      result.growthPotential *= 0.7;
      result.priceArbitrage *= 0.9;
      break;

    case 'aggressive':
      // 进取型：提高增长潜力和价差套利，降低市场验证
      result.growthPotential *= 1.5;
      result.priceArbitrage *= 1.2;
      result.marketValidation *= 0.8;
      result.reviewQuality *= 0.8;
      break;

    case 'moderate':
    default:
      // 稳健型：保持平衡，不做调整
      break;
  }

  return result;
}

/**
 * 归一化权重（确保总和为1）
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

/**
 * 生成推荐解释
 */
function generateRecommendationExplanation(state: UserIntentState): string {
  const parts: string[] = [];

  // 画像解释
  const personaNames: Record<UserPersona, string> = {
    newbie: '新手卖家',
    growing: '成长卖家',
    mature: '成熟卖家',
  };
  parts.push(`您当前的身份是【${personaNames[state.persona]}】`);

  // 目标解释
  if (state.goals.length > 0) {
    const goalNames: Record<UserGoal, string> = {
      quick_scale: '快速起量',
      stable_profit: '稳定利润',
      test_product: '测试新品',
      brand_building: '品牌建设',
    };
    const goalText = state.goals.map((g) => goalNames[g]).join('、');
    parts.push(`，主要目标是【${goalText}】`);
  }

  // 风险偏好解释
  const riskNames: Record<RiskTolerance, string> = {
    conservative: '保守型',
    moderate: '稳健型',
    aggressive: '进取型',
  };
  parts.push(`，风险偏好为【${riskNames[state.riskTolerance]}】`);

  // 权重调整解释
  const weights = calculateDynamicWeights(
    state.persona,
    state.goals,
    state.riskTolerance
  );

  // 找出权重最高的3个维度
  const sortedWeights = Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const dimensionNames: Record<string, string> = {
    socialBuzz: '社交爆火度',
    priceArbitrage: '价差套利空间',
    marketValidation: '市场验证度',
    visualTrendMatch: '视觉趋势匹配',
    videoEngagement: '视频互动率',
    priceCompetitiveness: '价格竞争力',
    growthPotential: '增长潜力',
    reviewQuality: '评价质量',
  };

  const topDimensions = sortedWeights
    .map(([key, value]) => `${dimensionNames[key]}(${Math.round(value * 100)}%)`)
    .join('、');

  parts.push(`。系统已根据您的偏好调整评分权重，重点关注：${topDimensions}`);

  return parts.join('');
}

// ============ 选择器（Selectors） ============

/**
 * 获取当前用户画像
 */
export const selectPersona = (state: UserIntentState) => state.persona;

/**
 * 获取当前目标
 */
export const selectGoals = (state: UserIntentState) => state.goals;

/**
 * 获取是否完成引导
 */
export const selectIsOnboardingComplete = (state: UserIntentState) =>
  state.isOnboardingComplete;

/**
 * 获取是否显示引导
 */
export const selectShowOnboarding = (state: UserIntentState) => state.showOnboarding;

/**
 * 获取动态权重
 */
export const selectDynamicWeights = (state: UserIntentState & UserIntentActions) =>
  state.getDynamicWeights();

/**
 * v4.0 状态管理 - Zustand Store
 * 管理原始数据、清洗数据、评分数据和UI状态
 */

import { create } from 'zustand';
import {
  V4AppState,
  DualPeriodRawData,
  CleanData,
  ScoredData,
  ETLProgress,
  ETLStageDetail,
  ETLStage,
} from '../types/v4.0';

interface V4Store extends V4AppState {
  // ================== 数据操作 ==================

  /**
   * 设置原始Excel数据
   */
  setRawData: (data: DualPeriodRawData) => void;

  /**
   * 设置清洗后的数据
   */
  setCleanData: (data: CleanData) => void;

  /**
   * 设置评分后的数据
   */
  setScoredData: (data: ScoredData) => void;

  // ================== UI操作 ==================

  /**
   * 切换当前步骤
   */
  setCurrentStep: (step: 'upload' | 'processing' | 'dashboard') => void;

  /**
   * 更新ETL进度
   */
  setETLProgress: (progress: ETLProgress) => void;

  /**
   * 更新单个ETL阶段
   */
  updateETLStage: (
    stage: ETLStage,
    updates: Partial<ETLStageDetail>
  ) => void;

  /**
   * 初始化ETL阶段
   */
  initETLStages: () => void;

  // ================== 错误处理 ==================

  /**
   * 设置错误信息
   */
  setError: (error: string | null) => void;

  /**
   * 设置加载状态
   */
  setIsLoading: (isLoading: boolean) => void;

  // ================== 重置 ==================

  /**
   * 重置所有状态
   */
  reset: () => void;

  /**
   * 重置数据状态（保留UI状态）
   */
  resetData: () => void;
}

// 初始ETL阶段
const initialETLStages: ETLStageDetail[] = [
  {
    stage: 'extract',
    name: '数据提取',
    description: '解析Excel文件，提取原始数据',
    status: 'pending',
    progress: 0,
  },
  {
    stage: 'transform',
    name: '数据清洗',
    description: '单位对齐、价格中值、视频链接提取',
    status: 'pending',
    progress: 0,
  },
  {
    stage: 'score',
    name: '数据评分',
    description: '八维度评分、三维流量融合、商机分层',
    status: 'pending',
    progress: 0,
  },
  {
    stage: 'load',
    name: '数据加载',
    description: 'IndexedDB本地存储 + Supabase云端同步',
    status: 'pending',
    progress: 0,
  },
];

// 初始ETL进度
const initialETLProgress: ETLProgress = {
  stage: 'extract',
  progress: 0,
  message: '准备就绪',
  startTime: new Date().toISOString(),
};

// 创建Store
export const useV4Store = create<V4Store>((set) => ({
  // ================== 初始状态 ==================

  // 数据状态
  rawData: null,
  cleanData: null,
  scoredData: null,

  // UI状态
  currentStep: 'upload',
  etlProgress: initialETLProgress,
  etlStages: initialETLStages,

  // 错误状态
  error: null,

  // 加载状态
  isLoading: false,

  // ================== 数据操作 ==================

  setRawData: (data) =>
    set((state) => ({
      ...state,
      rawData: data,
      error: null,
    })),

  setCleanData: (data) =>
    set((state) => ({
      ...state,
      cleanData: data,
      error: null,
    })),

  setScoredData: (data) =>
    set((state) => ({
      ...state,
      scoredData: data,
      error: null,
    })),

  // ================== UI操作 ==================

  setCurrentStep: (step) =>
    set((state) => ({
      ...state,
      currentStep: step,
    })),

  setETLProgress: (progress) =>
    set((state) => ({
      ...state,
      etlProgress: progress,
    })),

  updateETLStage: (stage, updates) =>
    set((state) => ({
      ...state,
      etlStages: state.etlStages.map((s) =>
        s.stage === stage ? { ...s, ...updates } : s
      ),
    })),

  initETLStages: () =>
    set((state) => ({
      ...state,
      etlStages: initialETLStages.map((s) => ({
        ...s,
        status: 'pending',
        progress: 0,
        duration: undefined,
      })),
      etlProgress: initialETLProgress,
    })),

  // ================== 错误处理 ==================

  setError: (error) =>
    set((state) => ({
      ...state,
      error,
    })),

  setIsLoading: (isLoading) =>
    set((state) => ({
      ...state,
      isLoading,
    })),

  // ================== 重置 ==================

  reset: () =>
    set({
      // 数据状态
      rawData: null,
      cleanData: null,
      scoredData: null,

      // UI状态
      currentStep: 'upload',
      etlProgress: initialETLProgress,
      etlStages: initialETLStages,

      // 错误状态
      error: null,

      // 加载状态
      isLoading: false,
    }),

  resetData: () =>
    set((state) => ({
      ...state,
      rawData: null,
      cleanData: null,
      scoredData: null,
      error: null,
    })),
}));

// ================== 选择器 (Selectors) ==================

/**
 * 获取当前ETL阶段
 */
export const getCurrentETLStage = (state: V4Store) =>
  state.etlStages.find((s) => s.stage === state.etlProgress.stage);

/**
 * 获取已完成阶段的数量
 */
export const getCompletedStagesCount = (state: V4Store) =>
  state.etlStages.filter((s) => s.status === 'completed').length;

/**
 * 获取总体进度百分比
 */
export const getTotalProgress = (state: V4Store) => {
  const completedCount = getCompletedStagesCount(state);
  const currentProgress = state.etlProgress.progress / 100;
  return Math.floor(((completedCount + currentProgress) / 4) * 100);
};

/**
 * 检查是否有数据
 */
export const hasData = (state: V4Store) =>
  !!state.rawData || !!state.cleanData || !!state.scoredData;

/**
 * 获取数据统计
 */
export const getDataStats = (state: V4Store) => {
  if (!state.scoredData) {
    return null;
  }

  return {
    totalProducts: state.scoredData.metadata.totalProducts,
    avgScore: state.scoredData.metadata.avgScore,
    scoredAt: state.scoredData.metadata.scoredAt,
  };
};

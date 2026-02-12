/**
 * TikTok选品系统 v3.1 - Supabase集成层
 *
 * 连接前端UI与v3.1核心引擎的API接口
 */

import { createClient } from '@supabase/supabase-js';
import type {
  ProductFeatureMatrix,
  ComprehensiveScores,
  CountryCode,
  BatchCollectionResult,
  ProfitAnalysis,
} from '../../v3.1_integration/types';

// ============================================================================
// Supabase客户端初始化
// ============================================================================

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ============================================================================
// v3.1数据采集API
// ============================================================================

/**
 * 触发批量数据采集
 */
export async function triggerBatchCollection(countries: CountryCode[]): Promise<BatchCollectionResult> {
  const { data, error } = await supabase.functions.invoke('v3.1-data-aggregator', {
    body: { countries, action: 'collect_all' },
  });

  if (error) throw error;
  return data as BatchCollectionResult;
}

/**
 * 获取数据采集状态
 */
export async function getCollectionStatus(taskId: string): Promise<{
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  result?: BatchCollectionResult;
  error?: string;
}> {
  const { data, error } = await supabase.functions.invoke('v3.1-data-aggregator', {
    body: { action: 'get_status', task_id: taskId },
  });

  if (error) throw error;
  return data;
}

/**
 * 获取采集的商品数据
 */
export async function getCollectedProducts(params: {
  countries?: CountryCode[];
  sources?: string[];
  limit?: number;
  offset?: number;
}): Promise<ProductFeatureMatrix[]> {
  const { data, error } = await supabase
    .from('v3.1_product_features')
    .select('*')
    .in('country', params.countries || ['SG', 'MY', 'TH', 'VN'])
    .range(params.offset || 0, (params.offset || 0) + (params.limit || 50) - 1)
    .order('collected_at', { ascending: false });

  if (error) throw error;
  return data as ProductFeatureMatrix[];
}

// ============================================================================
// v3.1图片匹配API
// ============================================================================

/**
 * 初始化图片匹配引擎（加载CLIP模型）
 */
export async function initializeImageMatcher(): Promise<{
  success: boolean;
  message: string;
}> {
  const { data, error } = await supabase.functions.invoke('v3.1-image-matcher', {
    body: { action: 'initialize' },
  });

  if (error) throw error;
  return data;
}

/**
 * 查找相似商品（Top-K）
 */
export async function findSimilarProducts(imageUrl: string, k: number = 5): Promise<{
  product_id: string;
  similarity: number;
  image_url: string;
}[]> {
  const { data, error } = await supabase.functions.invoke('v3.1-image-matcher', {
    body: { action: 'find_similar', image_url: imageUrl, k },
  });

  if (error) throw error;
  return data;
}

/**
 * 批量生成图片特征
 */
export async function generateImageFeatures(productIds: string[]): Promise<Map<string, {
  avg_clip_similarity: number;
  top5_similar_products: string[];
  image_quality_score: number;
}>> {
  const { data, error } = await supabase.functions.invoke('v3.1-image-matcher', {
    body: { action: 'batch_generate_features', product_ids: productIds },
  });

  if (error) throw error;
  return new Map(Object.entries(data));
}

// ============================================================================
// v3.1利润计算API
// ============================================================================

/**
 * 计算单个商品利润分析
 */
export async function calculateProfit(input: {
  gmv_local: number;
  currency: string;
  country: CountryCode;
  procurement_cost_rate?: number;
}): Promise<ProfitAnalysis> {
  const { data, error } = await supabase.functions.invoke('v3.1-profit-calculator', {
    body: { action: 'calculate', ...input },
  });

  if (error) throw error;
  return data as ProfitAnalysis;
}

/**
 * 批量计算利润
 */
export async function calculateBatchProfits(inputs: Array<{
  gmv_local: number;
  currency: string;
  country: CountryCode;
  procurement_cost_rate?: number;
}>): Promise<Map<string, ProfitAnalysis>> {
  const { data, error } = await supabase.functions.invoke('v3.1-profit-calculator', {
    body: { action: 'batch_calculate', inputs },
  });

  if (error) throw error;
  return new Map(Object.entries(data));
}

/**
 * 更新汇率配置
 */
export async function updateExchangeRates(rates: Partial<Record<string, number>>): Promise<{
  success: boolean;
  new_rates: Record<string, number>;
}> {
  const { data, error } = await supabase.functions.invoke('v3.1-profit-calculator', {
    body: { action: 'update_rates', rates },
  });

  if (error) throw error;
  return data;
}

/**
 * 获取当前汇率
 */
export async function getCurrentExchangeRates(): Promise<Record<string, number>> {
  const { data, error } = await supabase.functions.invoke('v3.1-profit-calculator', {
    body: { action: 'get_rates' },
  });

  if (error) throw error;
  return data;
}

// ============================================================================
// v3.1综合评分API
// ============================================================================

/**
 * 计算商品的综合评分
 */
export async function calculateComprehensiveScore(productId: string): Promise<ComprehensiveScores> {
  const { data, error } = await supabase.functions.invoke('v3.1-scoring-engine', {
    body: { action: 'calculate', product_id: productId },
  });

  if (error) throw error;
  return data as ComprehensiveScores;
}

/**
 * 批量计算综合评分
 */
export async function calculateBatchScores(productIds: string[]): Promise<ComprehensiveScores[]> {
  const { data, error } = await supabase.functions.invoke('v3.1-scoring-engine', {
    body: { action: 'batch_calculate', product_ids: productIds },
  });

  if (error) throw error;
  return data as ComprehensiveScores[];
}

/**
 * 获取推荐商品（按评分排序）
 */
export async function getRecommendedProducts(params: {
  countries?: CountryCode[];
  min_score?: number;
  min_profit_margin?: number;
  limit?: number;
}): Promise<ComprehensiveScores[]> {
  const { data, error } = await supabase.functions.invoke('v3.1-scoring-engine', {
    body: {
      action: 'get_recommendations',
      ...params,
    },
  });

  if (error) throw error;
  return data as ComprehensiveScores[];
}

// ============================================================================
// React Hooks
// ============================================================================

import { useEffect, useState, useCallback } from 'react';

/**
 * 使用数据采集状态Hook
 */
export function useDataCollection(taskId?: string) {
  const [status, setStatus] = useState<'idle' | 'collecting' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BatchCollectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCollection = useCallback(async (countries: CountryCode[]) => {
    setStatus('collecting');
    setProgress(0);
    setError(null);

    try {
      const result = await triggerBatchCollection(countries);
      setResult(result);
      setStatus('completed');
      setProgress(100);
    } catch (err: any) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  // 轮询状态（如果有taskId）
  useEffect(() => {
    if (!taskId || status !== 'collecting') return;

    const interval = setInterval(async () => {
      try {
        const state = await getCollectionStatus(taskId);
        setProgress(state.progress);

        if (state.status === 'completed') {
          setResult(state.result!);
          setStatus('completed');
          clearInterval(interval);
        } else if (state.status === 'failed') {
          setError(state.error || 'Collection failed');
          setStatus('error');
          clearInterval(interval);
        }
      } catch (err: any) {
        console.error('Failed to poll status:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [taskId, status]);

  return {
    status,
    progress,
    result,
    error,
    startCollection,
  };
}

/**
 * 使用商品列表Hook
 */
export function useProducts(params: {
  countries?: CountryCode[];
  limit?: number;
}) {
  const [products, setProducts] = useState<ProductFeatureMatrix[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setError(null);

      try {
        const data = await getCollectedProducts(params);
        setProducts(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, [params.countries, params.limit]);

  return { products, loading, error, refetch: () => loadProducts() };
}

/**
 * 使用利润分析Hook
 */
export function useProfitAnalysis() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculate = useCallback(async (input: {
    gmv_local: number;
    currency: string;
    country: CountryCode;
  }): Promise<ProfitAnalysis | null> => {
    setLoading(true);
    setError(null);

    try {
      const result = await calculateProfit(input);
      return result;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { calculate, loading, error };
}

/**
 * 使用综合评分Hook
 */
export function useComprehensiveScores() {
  const [scores, setScores] = useState<ComprehensiveScores[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculateScores = useCallback(async (productIds: string[]) => {
    setLoading(true);
    setError(null);

    try {
      const result = await calculateBatchScores(productIds);
      setScores(result);
      return result;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getRecommendations = useCallback(async (params: {
    countries?: CountryCode[];
    min_score?: number;
    min_profit_margin?: number;
    limit?: number;
  }) => {
    setLoading(true);
    setError(null);

    try {
      const result = await getRecommendedProducts(params);
      setScores(result);
      return result;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    scores,
    loading,
    error,
    calculateScores,
    getRecommendations,
  };
}

/**
 * 使用汇率Hook
 */
export function useExchangeRates() {
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRates() {
      setLoading(true);
      setError(null);

      try {
        const data = await getCurrentExchangeRates();
        setRates(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadRates();
  }, []);

  const updateRates = useCallback(async (newRates: Partial<Record<string, number>>) => {
    setError(null);

    try {
      const result = await updateExchangeRates(newRates);
      setRates(result.new_rates);
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  return { rates, loading, error, updateRates };
}

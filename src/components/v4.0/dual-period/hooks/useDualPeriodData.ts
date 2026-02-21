/**
 * 双周期数据获取 Hook
 *
 * @module components/v4.0/dual-period/hooks/useDualPeriodData
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type {
  DualPeriodRequest,
  DualPeriodResponse,
  DualPeriodProduct,
  DualPeriodStats,
  PeriodInfo,
} from '@/types/dual-period';

// 缓存配置
const CACHE_DURATION = 5 * 60 * 1000; // 5分钟

interface CacheEntry {
  data: DualPeriodResponse;
  timestamp: number;
}

// 内存缓存
const cache = new Map<string, CacheEntry>();

interface UseDualPeriodDataOptions {
  /** 是否启用缓存 */
  enableCache?: boolean;
  /** 缓存键前缀 */
  cacheKey?: string;
  /** 错误重试次数 */
  retryCount?: number;
  /** 重试延迟（毫秒） */
  retryDelay?: number;
}

interface UseDualPeriodDataReturn {
  /** 产品列表 */
  products: DualPeriodProduct[];
  /** 统计数据 */
  stats: DualPeriodStats | null;
  /** 当前周期信息 */
  currentPeriod: PeriodInfo | null;
  /** 参考周期信息 */
  referencePeriod: PeriodInfo | null;
  /** 加载状态 */
  isLoading: boolean;
  /** 错误信息 */
  error: Error | null;
  /** 重新获取数据 */
  refetch: () => Promise<void>;
  /** 是否有更多数据 */
  hasMore: boolean;
  /** 加载更多 */
  loadMore: () => Promise<void>;
}

/**
 * 双周期数据获取 Hook
 *
 * @example
 * ```typescript
 * const { products, stats, isLoading, error } = useDualPeriodData({
 *   currentPeriodId: 'uuid-1',
 *   referencePeriodId: 'uuid-2',
 *   filters: { viewMode: 'darkhorse' }
 * });
 * ```
 */
export function useDualPeriodData(
  request: DualPeriodRequest | null,
  options: UseDualPeriodDataOptions = {}
): UseDualPeriodDataReturn {
  const {
    enableCache = true,
    retryCount = 3,
    retryDelay = 1000,
  } = options;

  const [products, setProducts] = useState<DualPeriodProduct[]>([]);
  const [stats, setStats] = useState<DualPeriodStats | null>(null);
  const [currentPeriod, setCurrentPeriod] = useState<PeriodInfo | null>(null);
  const [referencePeriod, setReferencePeriod] = useState<PeriodInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const retryCountRef = useRef(0);

  const LIMIT = 100; // 每页数量

  /**
   * 生成缓存键
   */
  const getCacheKey = useCallback((): string => {
    if (!request) return '';
    return `dual-period:${request.currentPeriodId}:${request.referencePeriodId}:${JSON.stringify(request.filters)}:${request.sortBy}`;
  }, [request]);

  /**
   * 获取数据
   */
  const fetchData = useCallback(async (isLoadMore = false) => {
    if (!request) return;

    // 取消之前的请求
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const cacheKey = getCacheKey();

    // 检查缓存
    if (enableCache && !isLoadMore) {
      const cached = cache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        setProducts(cached.data.products);
        setStats(cached.data.stats);
        setCurrentPeriod(cached.data.currentPeriod);
        setReferencePeriod(cached.data.referencePeriod);
        setHasMore(cached.data.products.length >= LIMIT);
        return;
      }
    }

    setIsLoading(true);
    setError(null);

    try {
      // 调用 Edge Function
      const { data, error: functionError } = await supabase.functions.invoke(
        'dual-period-analysis',
        {
          body: {
            ...request,
            limit: LIMIT,
            offset: isLoadMore ? offset : 0,
          },
        }
      );

      if (functionError) {
        throw new Error(functionError.message);
      }

      const response = data as DualPeriodResponse;

      // 更新状态
      if (isLoadMore) {
        setProducts((prev) => [...prev, ...response.products]);
      } else {
        setProducts(response.products);
        setStats(response.stats);
        setCurrentPeriod(response.currentPeriod);
        setReferencePeriod(response.referencePeriod);

        // 更新缓存
        if (enableCache) {
          cache.set(cacheKey, {
            data: response,
            timestamp: Date.now(),
          });
        }
      }

      setHasMore(response.products.length >= LIMIT);
      setOffset(isLoadMore ? offset + LIMIT : LIMIT);
      retryCountRef.current = 0;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      // 重试逻辑
      if (retryCountRef.current < retryCount) {
        retryCountRef.current++;
        setTimeout(() => fetchData(isLoadMore), retryDelay * retryCountRef.current);
        return;
      }

      setError(error);
    } finally {
      setIsLoading(false);
    }
  }, [request, enableCache, getCacheKey, offset, retryCount, retryDelay]);

  /**
   * 重新获取数据
   */
  const refetch = useCallback(async () => {
    // 清除缓存
    if (request) {
      cache.delete(getCacheKey());
    }
    setOffset(0);
    await fetchData(false);
  }, [fetchData, getCacheKey, request]);

  /**
   * 加载更多
   */
  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;
    await fetchData(true);
  }, [fetchData, isLoading, hasMore]);

  // 自动获取数据
  useEffect(() => {
    setOffset(0);
    fetchData(false);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchData]);

  return {
    products,
    stats,
    currentPeriod,
    referencePeriod,
    isLoading,
    error,
    refetch,
    hasMore,
    loadMore,
  };
}

/**
 * 获取可用周期列表
 */
export function useAvailablePeriods(country: string = 'ALL') {
  const [periods, setPeriods] = useState<PeriodInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchPeriods = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
        .from('periods')
        .select('*')
        .eq('country', country)
        .order('period_date', { ascending: false })
        .limit(50);

      if (queryError) {
        throw new Error(queryError.message);
      }

      const formattedPeriods: PeriodInfo[] = (data || []).map((p) => ({
        id: p.id,
        periodDate: p.period_date,
        periodType: p.period_type,
        year: p.year,
        month: p.month ?? undefined,
        weekNumber: p.week_number ?? undefined,
        dateStart: p.date_start,
        dateEnd: p.date_end,
        country: p.country,
      }));

      setPeriods(formattedPeriods);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [country]);

  useEffect(() => {
    fetchPeriods();
  }, [fetchPeriods]);

  return { periods, isLoading, error, refetch: fetchPeriods };
}

/**
 * 清除缓存
 */
export function clearDualPeriodCache(): void {
  cache.clear();
}

export default useDualPeriodData;

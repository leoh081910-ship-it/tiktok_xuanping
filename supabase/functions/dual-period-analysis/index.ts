/**
 * 双周期对比分析 Edge Function
 *
 * Endpoint: POST /functions/v1/dual-period-analysis
 *
 * 功能：
 * 1. 查询本期和参考期数据
 * 2. 计算差异（排名变化、增长率）
 * 3. 识别黑马产品
 * 4. 返回统计信息和产品列表
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// CORS 配置
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// 请求参数接口
interface DualPeriodRequest {
  currentPeriodId: string;
  referencePeriodId: string;
  filters?: {
    categories?: string[];
    minScore?: number;
    viewMode?: 'all' | 'new' | 'rising' | 'darkhorse';
  };
  sortBy?: 'growth' | 'rankChange' | 'score' | 'sales';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

// 响应数据接口
interface DualPeriodResponse {
  products: DualPeriodProduct[];
  stats: DualPeriodStats;
  currentPeriod: PeriodInfo;
  referencePeriod: PeriodInfo;
  total: number;
}

interface PeriodInfo {
  id: string;
  periodDate: string;
  periodType: string;
  year: number;
  month?: number;
  weekNumber?: number;
  dateStart: string;
  dateEnd: string;
  country: string;
}

interface DualPeriodProduct {
  product: {
    id: string;
    productId: string;
    title: string;
    category?: string;
    imageUrl?: string;
  };
  current: PeriodProductData;
  reference: PeriodProductData | null;
  diff: DiffData;
  darkHorse: DarkHorseResult;
}

interface PeriodProductData {
  id: string;
  periodId: string;
  productId: string;
  rankTotal?: number;
  sales?: number;
  gmv?: number;
  scoreTotal?: number;
  scoreGrowthPotential?: number;
  videoUrls?: string[];
  createdAt: string;
}

interface DiffData {
  isNewEntry: boolean;
  isDropped: boolean;
  growthRate: number | null;
  gmvGrowthRate: number | null;
  rankChange: number | null;
  referenceRank: number | null;
  referenceSales: number | null;
  referenceGmv: number | null;
  referencePeriodId: string | null;
  hasAssetChange: boolean;
  newAssets: string[];
  replacedAssets: string[];
}

interface DarkHorseResult {
  isDarkHorse: boolean;
  confidence: number;
  reasons: string[];
  score: number;
  conditionsMet: number;
  totalConditions: number;
}

interface DualPeriodStats {
  total: number;
  newEntries: number;
  rising: number;
  falling: number;
  darkHorses: number;
  avgGrowth: number;
  maxGrowth: number;
  minGrowth: number;
}

/**
 * 主处理函数
 */
serve(async (req) => {
  // 处理 CORS 预检请求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 验证请求方法
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 解析请求体
    const body: DualPeriodRequest = await req.json();

    // 验证必要参数
    if (!body.currentPeriodId || !body.referencePeriodId) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters: currentPeriodId, referencePeriodId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 创建 Supabase 客户端
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // 1. 获取周期信息
    const { data: periods, error: periodsError } = await supabaseClient
      .from('periods')
      .select('*')
      .in('id', [body.currentPeriodId, body.referencePeriodId]);

    if (periodsError) {
      throw new Error(`Failed to fetch periods: ${periodsError.message}`);
    }

    const currentPeriod = periods?.find((p) => p.id === body.currentPeriodId);
    const referencePeriod = periods?.find((p) => p.id === body.referencePeriodId);

    if (!currentPeriod || !referencePeriod) {
      return new Response(
        JSON.stringify({ error: 'Period not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. 获取本期产品数据
    let currentQuery = supabaseClient
      .from('period_products')
      .select(`
        *,
        product:products(id, product_id, title, category, image_url)
      `)
      .eq('period_id', body.currentPeriodId);

    // 应用分类过滤
    if (body.filters?.categories && body.filters.categories.length > 0) {
      currentQuery = currentQuery.in('product.category', body.filters.categories);
    }

    // 应用最低分数过滤
    if (body.filters?.minScore) {
      currentQuery = currentQuery.gte('score_total', body.filters.minScore);
    }

    const { data: currentProducts, error: currentError } = await currentQuery;

    if (currentError) {
      throw new Error(`Failed to fetch current products: ${currentError.message}`);
    }

    // 3. 获取参考期产品数据
    const { data: referenceProducts, error: referenceError } = await supabaseClient
      .from('period_products')
      .select('*')
      .eq('period_id', body.referencePeriodId);

    if (referenceError) {
      throw new Error(`Failed to fetch reference products: ${referenceError.message}`);
    }

    // 4. 构建参考期产品映射
    const referenceMap = new Map();
    referenceProducts?.forEach((p) => {
      referenceMap.set(p.product_id, p);
    });

    // 5. 处理产品数据
    const processedProducts: DualPeriodProduct[] = [];
    let newEntries = 0;
    let rising = 0;
    let falling = 0;
    let darkHorses = 0;
    let totalGrowth = 0;
    let growthCount = 0;
    let maxGrowth = -Infinity;
    let minGrowth = Infinity;

    for (const current of currentProducts || []) {
      const reference = referenceMap.get(current.product_id);

      // 计算差异
      const diff = calculateDiff(current, reference);

      // 识别黑马
      const darkHorse = detectDarkHorse(current, diff);

      const product: DualPeriodProduct = {
        product: {
          id: current.product.id,
          productId: current.product.product_id,
          title: current.product.title,
          category: current.product.category,
          imageUrl: current.product.image_url,
        },
        current: {
          id: current.id,
          periodId: current.period_id,
          productId: current.product_id,
          rankTotal: current.rank_total,
          sales: current.sales,
          gmv: current.gmv,
          scoreTotal: current.score_total,
          scoreGrowthPotential: current.score_growth_potential,
          videoUrls: current.video_urls || [],
          createdAt: current.created_at,
        },
        reference: reference
          ? {
              id: reference.id,
              periodId: reference.period_id,
              productId: reference.product_id,
              rankTotal: reference.rank_total,
              sales: reference.sales,
              gmv: reference.gmv,
              scoreTotal: reference.score_total,
              scoreGrowthPotential: reference.score_growth_potential,
              videoUrls: reference.video_urls || [],
              createdAt: reference.created_at,
            }
          : null,
        diff,
        darkHorse,
      };

      // 统计
      if (diff.isNewEntry) newEntries++;
      if ((diff.rankChange ?? 0) > 0 || (diff.growthRate ?? 0) > 0) rising++;
      if ((diff.rankChange ?? 0) < 0 || (diff.growthRate ?? 0) < 0) falling++;
      if (darkHorse.isDarkHorse) darkHorses++;

      if (diff.growthRate != null) {
        totalGrowth += diff.growthRate;
        growthCount++;
        maxGrowth = Math.max(maxGrowth, diff.growthRate);
        minGrowth = Math.min(minGrowth, diff.growthRate);
      }

      processedProducts.push(product);
    }

    // 6. 应用视图模式过滤
    let filteredProducts = processedProducts;
    switch (body.filters?.viewMode) {
      case 'new':
        filteredProducts = filteredProducts.filter((p) => p.diff.isNewEntry);
        break;
      case 'rising':
        filteredProducts = filteredProducts.filter(
          (p) => (p.diff.rankChange ?? 0) > 0 || (p.diff.growthRate ?? 0) > 0
        );
        break;
      case 'darkhorse':
        filteredProducts = filteredProducts.filter((p) => p.darkHorse.isDarkHorse);
        break;
    }

    // 7. 排序
    const sortBy = body.sortBy || 'growth';
    const sortOrder = body.sortOrder || 'desc';

    filteredProducts.sort((a, b) => {
      let valueA: number;
      let valueB: number;

      switch (sortBy) {
        case 'growth':
          valueA = a.diff.growthRate ?? -Infinity;
          valueB = b.diff.growthRate ?? -Infinity;
          break;
        case 'rankChange':
          valueA = a.diff.rankChange ?? -Infinity;
          valueB = b.diff.rankChange ?? -Infinity;
          break;
        case 'score':
          valueA = a.current.scoreTotal ?? 0;
          valueB = b.current.scoreTotal ?? 0;
          break;
        case 'sales':
          valueA = a.current.sales ?? 0;
          valueB = b.current.sales ?? 0;
          break;
        default:
          valueA = 0;
          valueB = 0;
      }

      return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
    });

    // 8. 分页
    const limit = body.limit || 100;
    const offset = body.offset || 0;
    const paginatedProducts = filteredProducts.slice(offset, offset + limit);

    // 9. 构建响应
    const response: DualPeriodResponse = {
      products: paginatedProducts,
      stats: {
        total: processedProducts.length,
        newEntries,
        rising,
        falling,
        darkHorses,
        avgGrowth: growthCount > 0 ? Math.round((totalGrowth / growthCount) * 10) / 10 : 0,
        maxGrowth: growthCount > 0 ? Math.round(maxGrowth * 10) / 10 : 0,
        minGrowth: growthCount > 0 ? Math.round(minGrowth * 10) / 10 : 0,
      },
      currentPeriod: {
        id: currentPeriod.id,
        periodDate: currentPeriod.period_date,
        periodType: currentPeriod.period_type,
        year: currentPeriod.year,
        month: currentPeriod.month,
        weekNumber: currentPeriod.week_number,
        dateStart: currentPeriod.date_start,
        dateEnd: currentPeriod.date_end,
        country: currentPeriod.country,
      },
      referencePeriod: {
        id: referencePeriod.id,
        periodDate: referencePeriod.period_date,
        periodType: referencePeriod.period_type,
        year: referencePeriod.year,
        month: referencePeriod.month,
        weekNumber: referencePeriod.week_number,
        dateStart: referencePeriod.date_start,
        dateEnd: referencePeriod.date_end,
        country: referencePeriod.country,
      },
      total: filteredProducts.length,
    };

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in dual-period-analysis:', error);

    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

/**
 * 计算差异
 */
function calculateDiff(
  current: any,
  reference: any | null
): DiffData {
  if (!reference) {
    return {
      isNewEntry: true,
      isDropped: false,
      growthRate: null,
      gmvGrowthRate: null,
      rankChange: null,
      referenceRank: null,
      referenceSales: null,
      referenceGmv: null,
      referencePeriodId: null,
      hasAssetChange: false,
      newAssets: current.video_urls || [],
      replacedAssets: [],
    };
  }

  // 计算排名变化
  const rankChange =
    reference.rank_total != null && current.rank_total != null
      ? reference.rank_total - current.rank_total
      : null;

  // 计算增长率
  const growthRate =
    reference.sales != null && reference.sales > 0
      ? Math.round(((current.sales - reference.sales) / reference.sales) * 1000) / 10
      : null;

  const gmvGrowthRate =
    reference.gmv != null && reference.gmv > 0
      ? Math.round(((current.gmv - reference.gmv) / reference.gmv) * 1000) / 10
      : null;

  // 检测素材变化
  const currentUrls = new Set(current.video_urls || []);
  const referenceUrls = new Set(reference.video_urls || []);

  const newAssets = (current.video_urls || []).filter(
    (url: string) => !referenceUrls.has(url)
  );
  const replacedAssets = (reference.video_urls || []).filter(
    (url: string) => !currentUrls.has(url)
  );

  return {
    isNewEntry: false,
    isDropped: false,
    growthRate,
    gmvGrowthRate,
    rankChange,
    referenceRank: reference.rank_total,
    referenceSales: reference.sales,
    referenceGmv: reference.gmv,
    referencePeriodId: reference.period_id,
    hasAssetChange: newAssets.length > 0 || replacedAssets.length > 0,
    newAssets,
    replacedAssets,
  };
}

/**
 * 识别黑马
 */
function detectDarkHorse(
  current: any,
  diff: DiffData
): DarkHorseResult {
  const result: DarkHorseResult = {
    isDarkHorse: false,
    confidence: 0,
    reasons: [],
    score: 0,
    conditionsMet: 0,
    totalConditions: 5,
  };

  // 默认标准
  const minGrowthRate = 50;
  const minRankChange = 10;
  const minOpportunityScore = 70;
  const referenceRankRange: [number, number] = [11, 100];
  const maxCurrentRank = 50;

  // 新品特殊处理
  if (diff.isNewEntry) {
    const headCondition =
      current.rank_total != null && current.rank_total <= maxCurrentRank;
    const scoreCondition =
      current.score_growth_potential != null &&
      current.score_growth_potential >= minOpportunityScore;

    if (headCondition && scoreCondition) {
      result.isDarkHorse = true;
      result.confidence = Math.min(
        60 + (current.score_growth_potential - minOpportunityScore),
        95
      );
      result.reasons = [
        '新品上榜',
        `机会分数 ${current.score_growth_potential.toFixed(1)}`,
      ];
      result.score = 100;
      result.conditionsMet = 2;
    }

    return result;
  }

  // 需要参考期数据
  if (diff.referenceRank == null || diff.referenceSales == null) {
    return result;
  }

  // 评估各项条件
  const conditions: Array<{ met: boolean; reason: string; score: number }> = [];

  // 条件1：销量增长率
  const growthRate = diff.growthRate ?? 0;
  const growthMet = growthRate >= minGrowthRate;
  conditions.push({
    met: growthMet,
    reason: `销量增长 ${growthRate.toFixed(1)}%`,
    score: growthMet ? 25 : 0,
  });

  // 条件2：排名上升
  const rankChange = diff.rankChange ?? 0;
  const rankMet = rankChange >= minRankChange;
  conditions.push({
    met: rankMet,
    reason: `排名上升 ${rankChange} 位`,
    score: rankMet ? 25 : 0,
  });

  // 条件3：机会分数
  const opportunityScore = current.score_growth_potential ?? 0;
  const opportunityMet = opportunityScore >= minOpportunityScore;
  conditions.push({
    met: opportunityMet,
    reason: `机会分数 ${opportunityScore.toFixed(1)}`,
    score: opportunityMet ? 20 : 0,
  });

  // 条件4：参考期排名范围
  const referenceRank = diff.referenceRank ?? 999;
  const rangeMet =
    referenceRank >= referenceRankRange[0] &&
    referenceRank <= referenceRankRange[1];
  conditions.push({
    met: rangeMet,
    reason: `参考期排名 #${referenceRank}（潜力区间）`,
    score: rangeMet ? 15 : 0,
  });

  // 条件5：本期头部
  const currentRank = current.rank_total ?? 999;
  const headMet = currentRank <= maxCurrentRank;
  conditions.push({
    met: headMet,
    reason: `本期排名 #${currentRank}（头部区间）`,
    score: headMet ? 15 : 0,
  });

  // 统计
  result.conditionsMet = conditions.filter((c) => c.met).length;
  result.reasons = conditions.filter((c) => c.met).map((c) => c.reason);
  result.score = conditions.reduce((sum, c) => sum + c.score, 0);

  // 判断是否为黑马（满足3项及以上）
  if (result.conditionsMet >= 3) {
    result.isDarkHorse = true;
    result.confidence = Math.min(
      60 + (result.conditionsMet - 3) * 10 + (result.score - 60) / 4,
      100
    );
  }

  return result;
}

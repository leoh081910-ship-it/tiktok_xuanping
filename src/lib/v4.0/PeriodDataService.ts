/**
 * 周期数据服务
 * 负责将上传的数据保存到 periods 和 period_products 表
 */

import { supabase } from '@/integrations/supabase/client';
import type { AggregatedProduct, ScoredProduct } from '@/types/v4.0';

// 周期信息
export interface PeriodInfo {
  periodDate: string; // YYYY-MM-DD
  periodType: 'day' | 'week' | 'month';
  year: number;
  month?: number;
  weekNumber?: number;
  dateStart: string;
  dateEnd: string;
  country: string;
  sourceFiles: string[];
}

// 从文件名提取日期
function extractDateFromFileName(fileName: string): Date | null {
  // 尝试匹配各种日期格式
  const patterns = [
    /(\d{4})[-_]?(\d{2})[-_]?(\d{2})/, // 2025-02-21, 20250221, 2025_02_21
    /(\d{2})[-_]?(\d{2})[-_]?(\d{4})/, // 21-02-2025, 21_02_2025
    /(\d{4})(\d{2})(\d{2})/, // 20250221
  ];

  for (const pattern of patterns) {
    const match = fileName.match(pattern);
    if (match) {
      const [, y, m, d] = match;
      if (y.length === 4) {
        return new Date(`${y}-${m}-${d}`);
      } else {
        // 处理 DD-MM-YYYY 格式
        return new Date(`${d}-${y}-${m}`);
      }
    }
  }

  // 如果没有匹配到，返回今天
  return new Date();
}

// 检测周期类型
function detectPeriodType(fileName: string): 'day' | 'week' | 'month' {
  const lower = fileName.toLowerCase();
  if (lower.includes('week') || lower.includes('周') || lower.includes('7天') || lower.includes('7d')) {
    return 'week';
  }
  if (lower.includes('month') || lower.includes('月') || lower.includes('30天') || lower.includes('30d')) {
    return 'month';
  }
  return 'day';
}

// 计算周数
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// 计算周期开始和结束日期
function getPeriodDateRange(date: Date, periodType: 'day' | 'week' | 'month'): { start: string; end: string } {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();

  if (periodType === 'day') {
    const dateStr = date.toISOString().split('T')[0];
    return { start: dateStr, end: dateStr };
  }

  if (periodType === 'week') {
    // 获取本周一和周日
    const dayOfWeek = date.getDay(); // 0=周日, 1=周一...
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const sundayOffset = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;

    const monday = new Date(date);
    monday.setDate(day + mondayOffset);
    const sunday = new Date(date);
    sunday.setDate(day + sundayOffset);

    return {
      start: monday.toISOString().split('T')[0],
      end: sunday.toISOString().split('T')[0],
    };
  }

  if (periodType === 'month') {
    // 获取月初和月末
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    return {
      start: firstDay.toISOString().split('T')[0],
      end: lastDay.toISOString().split('T')[0],
    };
  }

  return { start: date.toISOString().split('T')[0], end: date.toISOString().split('T')[0] };
}

// 从文件名生成周期信息
export function generatePeriodInfo(fileNames: string[], country: string = 'ALL'): PeriodInfo {
  // 使用第一个文件名提取日期
  const firstFile = fileNames[0] || 'data.xlsx';
  const date = extractDateFromFileName(firstFile);
  const periodType = detectPeriodType(firstFile);
  const dateRange = getPeriodDateRange(date, periodType);

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const weekNumber = periodType === 'week' ? getWeekNumber(date) : undefined;

  return {
    periodDate: date.toISOString().split('T')[0],
    periodType,
    year,
    month: periodType !== 'day' ? month : undefined,
    weekNumber,
    dateStart: dateRange.start,
    dateEnd: dateRange.end,
    country,
    sourceFiles: fileNames,
  };
}

// 保存周期到数据库
export async function savePeriod(periodInfo: PeriodInfo): Promise<string | null> {
  try {
    // 检查是否已存在相同周期
    const { data: existing } = await supabase
      .from('periods')
      .select('id')
      .eq('country', periodInfo.country)
      .eq('period_type', periodInfo.periodType)
      .eq('period_date', periodInfo.periodDate)
      .single();

    if (existing?.id) {
      console.log('[PeriodDataService] 周期已存在:', existing.id);
      return existing.id;
    }

    // 创建新周期
    const { data, error } = await supabase
      .from('periods')
      .insert({
        period_date: periodInfo.periodDate,
        period_type: periodInfo.periodType,
        year: periodInfo.year,
        month: periodInfo.month,
        week_number: periodInfo.weekNumber,
        date_start: periodInfo.dateStart,
        date_end: periodInfo.dateEnd,
        country: periodInfo.country,
        source_files: periodInfo.sourceFiles,
        data_source: 'tiktok',
      })
      .select('id')
      .single();

    if (error) {
      console.error('[PeriodDataService] 保存周期失败:', error);
      return null;
    }

    console.log('[PeriodDataService] 周期创建成功:', data.id);
    return data.id;
  } catch (err) {
    console.error('[PeriodDataService] 保存周期异常:', err);
    return null;
  }
}

// 保存或更新产品
async function saveProduct(product: AggregatedProduct): Promise<string | null> {
  try {
    // 使用标题作为唯一标识
    const productId = `tt_${Buffer.from(product.title).toString('base64').slice(0, 32)}`;

    const { data, error } = await supabase
      .from('products')
      .upsert({
        id: productId,
        product_id: productId,
        title: product.title,
        image_url: product.imageUrl,
        current_price: product.price?.cny,
        total_sales: product.salesVolume,
      }, {
        onConflict: 'id',
        ignoreDuplicates: false,
      })
      .select('id')
      .single();

    if (error) {
      console.error('[PeriodDataService] 保存产品失败:', error);
      return null;
    }

    return data?.id || productId;
  } catch (err) {
    console.error('[PeriodDataService] 保存产品异常:', err);
    return null;
  }
}

// 保存周期产品快照
async function savePeriodProduct(
  periodId: string,
  productId: string,
  product: ScoredProduct
): Promise<boolean> {
  try {
    // 提取排名数据
    const ranks = product.rankings || {};
    const scores = product.scores || {};

    const { error } = await supabase
      .from('period_products')
      .upsert({
        period_id: periodId,
        product_id: productId,
        rank_total: ranks.total,
        rank_video: ranks.video,
        rank_influencer: ranks.influencer,
        rank_live: ranks.live,
        rank_card: ranks.card,
        rank_new: ranks.new,
        rank_gmv: ranks.gmv,
        rank_surge: ranks.surge,
        rank_opportunity: ranks.opportunity,
        rank_keyword: ranks.keyword,
        sales: product.salesVolume,
        gmv: product.gmv,
        price_min: product.price?.min,
        price_max: product.price?.max,
        price_median: product.price?.cny,
        score_social_buzz: scores.socialBuzz,
        score_price_arbitrage: scores.priceArbitrage,
        score_market_validation: scores.marketValidation,
        score_visual_trend: scores.visualTrend,
        score_video_engagement: scores.videoEngagement,
        score_price_competitive: scores.priceCompetitive,
        score_growth_potential: scores.growthPotential,
        score_review_quality: scores.reviewQuality,
        score_total: product.totalScore,
        is_new: product.isNew,
        is_rising: product.diffData?.growthRate ? product.diffData.growthRate > 0 : false,
        is_dark_horse: product.isDarkHorse,
        video_urls: product.videoLinks || [],
      }, {
        onConflict: 'period_id,product_id',
        ignoreDuplicates: false,
      });

    if (error) {
      console.error('[PeriodDataService] 保存周期产品失败:', error);
      return false;
    }

    return true;
  } catch (err) {
    console.error('[PeriodDataService] 保存周期产品异常:', err);
    return false;
  }
}

// 更新周期统计信息
async function updatePeriodStats(periodId: string, products: ScoredProduct[]): Promise<void> {
  try {
    const totalProducts = products.length;
    const totalSales = products.reduce((sum, p) => sum + (p.salesVolume || 0), 0);
    const totalGMV = products.reduce((sum, p) => sum + (p.gmv || 0), 0);
    const avgPrice = totalProducts > 0 ? totalGMV / totalSales : 0;

    await supabase
      .from('periods')
      .update({
        total_products: totalProducts,
        total_sales: totalSales,
        total_gmv: totalGMV,
        avg_price: avgPrice,
      })
      .eq('id', periodId);

    console.log('[PeriodDataService] 周期统计更新完成:', {
      periodId,
      totalProducts,
      totalSales,
      totalGMV,
    });
  } catch (err) {
    console.error('[PeriodDataService] 更新周期统计失败:', err);
  }
}

// 批量保存周期数据（主函数）
export interface SavePeriodDataResult {
  success: boolean;
  periodId: string | null;
  savedCount: number;
  error?: string;
}

export async function savePeriodData(
  fileNames: string[],
  products: ScoredProduct[],
  country: string = 'ALL'
): Promise<SavePeriodDataResult> {
  console.log('[PeriodDataService] 开始保存周期数据:', {
    fileCount: fileNames.length,
    productCount: products.length,
  });

  try {
    // 1. 生成周期信息
    const periodInfo = generatePeriodInfo(fileNames, country);
    console.log('[PeriodDataService] 周期信息:', periodInfo);

    // 2. 保存周期
    const periodId = await savePeriod(periodInfo);
    if (!periodId) {
      return {
        success: false,
        periodId: null,
        savedCount: 0,
        error: '创建周期失败',
      };
    }

    // 3. 批量保存产品和周期产品
    let savedCount = 0;
    const batchSize = 50; // 每批处理50个产品

    for (let i = 0; i < products.length; i += batchSize) {
      const batch = products.slice(i, i + batchSize);

      // 并行处理批次
      const results = await Promise.all(
        batch.map(async (product) => {
          // 保存产品
          const productId = await saveProduct(product);
          if (!productId) return false;

          // 保存周期产品
          const success = await savePeriodProduct(periodId, productId, product);
          return success;
        })
      );

      savedCount += results.filter(Boolean).length;

      // 更新进度（每批次）
      console.log(`[PeriodDataService] 保存进度: ${savedCount}/${products.length}`);
    }

    // 4. 更新周期统计
    await updatePeriodStats(periodId, products);

    console.log('[PeriodDataService] 保存完成:', {
      periodId,
      savedCount,
    });

    return {
      success: true,
      periodId,
      savedCount,
    };
  } catch (err) {
    console.error('[PeriodDataService] 保存周期数据异常:', err);
    return {
      success: false,
      periodId: null,
      savedCount: 0,
      error: err instanceof Error ? err.message : '未知错误',
    };
  }
}

export default {
  savePeriodData,
  generatePeriodInfo,
  savePeriod,
};

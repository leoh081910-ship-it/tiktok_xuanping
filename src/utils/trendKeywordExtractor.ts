/**
 * 视觉趋势关键词提取工具
 *
 * 用途：从榜单商品中提取热门视觉关键词，用于评分商机商品的视觉趋势匹配度
 * 版本：v3.1.5
 */

import type { Product } from '@/lib/types';

/**
 * 预定义视觉关键词词典
 *
 * 分类：风格、材质、颜色、款式、场景等
 */
const VISUAL_KEYWORDS = [
  // 风格类
  'y2k', 'vintage', 'retro', 'aesthetic', 'kawaii',
  'boho', 'bohemian', 'chic', 'elegant', 'luxury', 'premium',
  'minimalist', 'simple', 'clean', 'modern', 'classic',
  'streetwear', 'urban', 'casual', 'formal', 'office',

  // 材质类
  'pearl', 'beaded', 'gold', 'silver', 'plated',
  'velvet', 'satin', 'silk', 'lace', 'crochet',
  'embroidered', 'embroidery', 'knit', 'woven',

  // 颜色类
  'pink', 'pastel', 'soft', 'glitter', 'sparkle', 'shimmer',
  'black', 'white', 'red', 'blue', 'green', 'yellow',

  // 饰品类型
  'hair', 'accessory', 'clips', 'hoop', 'dangling', 'choker',
  'bracelet', 'bangle', 'ring', 'necklace', 'chain', 'pendant',
  'ead', 'maangtik', 'bridal', 'jhumka', 'kundan',

  // 服装元素
  'floral', 'flower', 'botanical', 'print', 'striped', 'solid',
  'summer', 'beach', 'resort', 'winter', 'fall', 'spring',

  // 地域风格
  'korean', 'kstyle', 'kfashion', 'japanese', 'jstyle',
  'thai', 'vietnamese', 'chinese', 'indian',

  // 其他
  'cute', 'sweet', 'pretty', 'beautiful', 'gorgeous',
] as const;

/**
 * 从榜单商品中提取热门视觉关键词
 *
 * @param products - 榜单商品列表（通常是 Top 100）
 * @param options - 可选参数
 * @returns 热门视觉关键词数组（按出现频率排序）
 *
 * @example
 * ```typescript
 * const products = loadTop100Products();
 * const keywords = extractTrendVisualKeywords(products, {
 *   topN: 20,
 *   minCount: 5
 * });
 * // => ['y2k', 'pearl', 'beaded', 'vintage', ...]
 * ```
 */
export function extractTrendVisualKeywords(
  products: Product[],
  options?: {
    topN?: number;      // 返回前N个词，默认 20
    minCount?: number;  // 最小出现次数，默认 5
  }
): string[] {
  const { topN = 20, minCount = 5 } = options || {};

  const keywordCounts = new Map<string, number>();

  // 统计每个视觉关键词的出现次数
  products.forEach(product => {
    // 合并标题、标签、描述文本
    const text = (
      product.name + ' ' +
      (product.tiktokData?.hashtags?.join(' ') || '') + ' ' +
      (product.description || '')
    ).toLowerCase();

    // 统计匹配的视觉词
    VISUAL_KEYWORDS.forEach(keyword => {
      if (text.includes(keyword)) {
        keywordCounts.set(keyword, (keywordCounts.get(keyword) || 0) + 1);
      }
    });
  });

  // 过滤低频词，排序，返回 Top N
  return Array.from(keywordCounts.entries())
    .filter(([_, count]) => count >= minCount)
    .sort((a, b) => b[1] - a[1]) // 按出现次数降序
    .slice(0, topN)
    .map(([keyword]) => keyword);
}

/**
 * 从榜单商品中提取热门视觉关键词（按国家分类）
 *
 * @param productsByCountry - 按国家分类的商品列表
 * @param options - 可选参数
 * @returns 按国家分类的热门视觉关键词
 *
 * @example
 * ```typescript
 * const productsByCountry = {
 *   SG: loadSGProducts(),
 *   MY: loadMYProducts(),
 *   TH: loadTHProducts(),
 *   VN: loadVNProducts()
 * };
 * const keywords = extractTrendVisualKeywordsByCountry(productsByCountry);
 * // => { all: [...], SG: [...], MY: [...], TH: [...], VN: [...] }
 * ```
 */
export function extractTrendVisualKeywordsByCountry(
  productsByCountry: Record<string, Product[]>,
  options?: {
    topN?: number;
    minCount?: number;
  }
): Record<string, string[]> {
  const { topN = 20, minCount = 5 } = options || {};

  // 1. 提取全局热门词（所有国家合并）
  const allProducts = Object.values(productsByCountry).flat();
  const globalKeywords = extractTrendVisualKeywords(allProducts, { topN, minCount });

  // 2. 提取每个国家的热门词
  const countryKeywords: Record<string, string[]> = {
    all: globalKeywords,
  };

  Object.entries(productsByCountry).forEach(([country, products]) => {
    countryKeywords[country] = extractTrendVisualKeywords(products, { topN, minCount });
  });

  return countryKeywords;
}

/**
 * 加载预提取的趋势关键词
 *
 * 优先从 `trend_keywords.json` 加载，如果不存在则实时计算
 *
 * @returns 趋势关键词数组
 *
 * @example
 * ```typescript
 * const keywords = await loadTrendKeywords();
 * // => ['y2k', 'pearl', 'beaded', 'vintage', ...]
 * ```
 */
export async function loadTrendKeywords(): Promise<string[]> {
  try {
    // 尝试从数据文件加载
    const response = await fetch('/src/data/trend_keywords.json');

    if (!response.ok) {
      throw new Error('Trend keywords file not found');
    }

    const data = await response.json();

    // 返回全局关键词
    return data.keywords?.all || extractTrendVisualKeywords([]);
  } catch (error) {
    console.warn('Failed to load trend keywords, falling back to realtime extraction:', error);

    // 降级：实时计算
    try {
      const { loadAllRealData } = await import('@/data/realDataImporter');
      const products = await loadAllRealData();

      return extractTrendVisualKeywords(products);
    } catch (fallbackError) {
      console.error('Failed to extract trend keywords:', fallbackError);

      // 最终降级：返回空数组
      return [];
    }
  }
}

/**
 * 分析关键词趋势方向
 *
 * @param keyword - 关键词
 * @param historicalData - 历史关键词数据
 * @returns 趋势方向（上升、稳定、下降）
 */
export function analyzeKeywordTrend(
  keyword: string,
  historicalData: { date: string; keywords: string[] }[]
): 'up' | 'stable' | 'down' {
  // 提取该关键词在历史数据中的出现次数
  const counts = historicalData.map(data => {
    const count = data.keywords.filter(kw => kw === keyword).length;
    return count;
  });

  if (counts.length < 2) {
    return 'stable';
  }

  // 计算趋势
  const recent = counts.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, counts.length);
  const older = counts.slice(0, -3).reduce((a, b) => a + b, 0) / Math.max(1, counts.length - 3);

  if (recent > older * 1.2) {
    return 'up';
  } else if (recent < older * 0.8) {
    return 'down';
  } else {
    return 'stable';
  }
}

/**
 * 获取关键词统计数据
 *
 * @param products - 商品列表
 * @returns 关键词统计信息
 */
export function getKeywordStats(products: Product[]): Record<string, { count: number; trend: 'up' | 'stable' | 'down' }> {
  const keywords = extractTrendVisualKeywords(products, { topN: 100, minCount: 1 });
  const stats: Record<string, { count: number; trend: 'up' | 'stable' | 'down' }> = {};

  keywords.forEach(keyword => {
    const count = products.filter(product => {
      const text = (product.name + ' ' + (product.tiktokData?.hashtags?.join(' ') || '')).toLowerCase();
      return text.includes(keyword);
    }).length;

    stats[keyword] = {
      count,
      trend: 'stable', // 需要历史数据才能计算趋势
    };
  });

  return stats;
}

/**
 * 真实数据导入器 - 从转换后的 JSON 数据生成 Product 对象
 */

import type { Product } from '@/lib/types';

// ============================================================================
// 类型定义
// ============================================================================

interface RawExcelProduct {
  id: string;
  name: string;
  imageUrl?: string;
  images?: string[];
  sales: number;
  price: number; // 人民币价格
  price_original?: number; // 原始价格
  price_currency?: string; // 原始货币类型
  country: string;
  source: string;
  // 基础字段
  rank?: number;
  rating?: number;
  review_count?: number;
  growth_rate?: number;
  // 榜单数据字段
  gmv?: number; // 人民币 GMV
  gmv_original?: number; // 原始 GMV
  gmv_currency?: string; // 原始货币
  clicks?: number;
  ctr?: number;
  product_count?: number;
  // 保留原始数据用于调试
  raw_data?: Record<string, any>;
}

// ============================================================================
// 工具函数
// ============================================================================

/**
 * 基于种子的伪随机数生成器
 * 确保同一个商品每次都得到相同的评分
 */
function seededRandom(seed: string): number {
  // 使用简单的字符串哈希算法生成种子
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // 转换为32位整数
  }

  // 使用哈希值生成0-1之间的伪随机数
  const x = Math.sin(hash) * 10000;
  return x - Math.floor(x);
}

/**
 * 生成指定范围的伪随机数
 */
function randomRange(seed: string, min: number, max: number): number {
  const random = seededRandom(seed);
  return min + random * (max - min);
}

/**
 * 生成指定范围的伪随机整数
 */
function randomInt(seed: string, min: number, max: number): number {
  return Math.floor(randomRange(seed, min, max + 1));
}

// ============================================================================
// 数据转换函数
// ============================================================================

/**
 * 将原始 Excel 数据转换为 Product 类型
 */
function convertToProduct(raw: RawExcelProduct): Product {
  // 从 raw_data 中提取额外信息
  const extra = raw.raw_data || {};

  // 提取图片
  const images: string[] = [];
  if (raw.imageUrl) {
    images.push(raw.imageUrl);
  }
  if (raw.images && Array.isArray(raw.images)) {
    // 添加所有额外图片，去重
    for (const img of raw.images) {
      if (img && !images.includes(img)) {
        images.push(img);
      }
    }
  }

  // 尝试提取类目
  let category = 'others';
  for (const key of Object.keys(extra)) {
    const value = String(extra[key]).toLowerCase();
    if (value.includes('美妆') || value.includes('beauty')) {
      category = 'beauty';
      break;
    }
    if (value.includes('时尚') || value.includes('fashion') || value.includes('hijab')) {
      category = 'fashion';
      break;
    }
    if (value.includes('电子') || value.includes('electronics') || value.includes('bluetooth')) {
      category = 'electronics';
      break;
    }
    if (value.includes('家居') || value.includes('home')) {
      category = 'home';
      break;
    }
    if (value.includes('母婴') || value.includes('baby')) {
      category = 'baby';
      break;
    }
    if (value.includes('宠物') || value.includes('pet')) {
      category = 'pet';
      break;
    }
    if (value.includes('汽车') || value.includes('auto')) {
      category = 'auto';
      break;
    }
  }

  // 计算利润率（基于价格的简化逻辑）
  let profitMargin = 30; // 默认 30%
  if (raw.price > 0) {
    if (raw.price < 10) profitMargin = 50;
    else if (raw.price < 20) profitMargin = 40;
    else if (raw.price < 50) profitMargin = 35;
    else profitMargin = 25;
  }

  // 使用真实增长率，如果没有则根据排名推断
  let growthRate = raw.growth_rate;
  if (growthRate === undefined) {
    // 根据排名推断增长率（排名越高，增长越好）
    // 使用商品 ID 作为种子，确保评分固定
    if (raw.rank && raw.rank <= 10) {
      growthRate = randomRange(raw.id, 30, 50); // 前10名，30-50%
    } else if (raw.rank && raw.rank <= 50) {
      growthRate = randomRange(raw.id, 20, 35); // 前50名，20-35%
    } else {
      growthRate = randomRange(raw.id, 5, 25); // 其他，5-25%
    }
  }

  // 计算趋势（基于增长率）
  let growthTrend: 'up' | 'stable' | 'down' = 'stable';
  if (growthRate >= 15) {
    growthTrend = 'up';
  } else if (growthRate >= 5) {
    growthTrend = 'stable';
  } else {
    growthTrend = 'down';
  }

  return {
    id: raw.id,
    name: raw.name,
    nameEn: raw.name,
    description: `来源: ${raw.source}${raw.rank ? ` • 排名: #${raw.rank}` : ''}${raw.product_count ? ` • 同类: ${raw.product_count}个` : ''}${raw.price_currency ? ` • 原价: ${raw.price_currency} ${raw.price_original?.toFixed(2)}` : ''}`,
    images,
    price: {
      value: raw.price || 10,
      currency: 'CNY', // 人民币
      originalPrice: raw.price_original || (raw.price || 10) * 1.3,
      discount: 20,
    },
    sales: {
      total: raw.sales,
      daily: Math.floor(raw.sales * 0.02),
      weekly: Math.floor(raw.sales * 0.15),
      monthly: Math.floor(raw.sales * 0.55),
    },
    growth: {
      rate: growthRate,
      trend: growthTrend,
    },
    competition: {
      level: raw.rank && raw.rank <= 10 ? 'high' : raw.rank && raw.rank <= 50 ? 'medium' : 'low',
      score: raw.rank ? Math.max(20, 100 - raw.rank) : randomInt(raw.id, 60, 90),
      competitors: raw.product_count || (raw.rank ? raw.rank * 5 : randomInt(raw.id, 20, 120)),
    },
    category: {
      primary: category,
      secondary: category === 'others' ? '其他' : '精选',
      tags: [],
    },
    countries: [raw.country as 'SG' | 'MY' | 'TH' | 'VN'],
    profitMargin,
    // 榜单数据（来自 TK 商品榜）- 人民币
    rankingData: (raw.gmv || raw.clicks || raw.ctr || raw.product_count) ? {
      rank: raw.rank,
      gmv: raw.gmv,
      clicks: raw.clicks,
      ctr: raw.ctr,
      productCount: raw.product_count,
      period: '7天',
    } : undefined,
    supplier: {
      name: '1688供应商',
      platform: '1688',
      rating: raw.rating || parseFloat(randomRange(raw.id + '_rating', 4.0, 5.0).toFixed(1)),
      minOrder: 10,
    },
    logistics: {
      shippingTime: '3-7天',
      warehouseLocation: '深圳',
      shippingCost: parseFloat(randomRange(raw.id + '_shipping', 3, 8).toFixed(2)),
    },
    tiktokData: {
      videoCount: raw.sales ? Math.floor(raw.sales * 0.5) : randomInt(raw.id + '_video', 100, 2100),
      totalViews: raw.sales ? raw.sales * 100 : randomInt(raw.id + '_views', 10000, 1010000),
      engagement: raw.rating ? raw.rating * 2 : parseFloat(randomRange(raw.id + '_engage', 0, 10).toFixed(1)),
      hashtags: [],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// 数据加载函数
// ============================================================================

/**
 * 加载所有商品机会数据
 */
async function loadProductOpportunityData(): Promise<Product[]> {
  try {
    const modules = import.meta.glob('/src/data/excel_import/product_opportunity_*.json', {
      query: '?url',
      import: 'default',
    });

    const allProducts: Product[] = [];

    for (const path in modules) {
      // 跳过非国家文件
      if (!path.match(/product_opportunity_(SG|MY|TH|VN)\.json$/)) {
        continue;
      }

      try {
        const response = await fetch(path);
        const data = await response.json() as RawExcelProduct[];

        for (const raw of data) {
          const product = convertToProduct(raw);
          allProducts.push(product);
        }
      } catch (error) {
        console.error(`Failed to load ${path}:`, error);
      }
    }

    return allProducts;
  } catch (error) {
    console.error('Failed to load product opportunity data:', error);
    return [];
  }
}

/**
 * 加载所有榜单数据
 */
async function loadRankingData(): Promise<Product[]> {
  try {
    const modules = import.meta.glob('/src/data/excel_import/ranking_data_*.json', {
      query: '?url',
      import: 'default',
    });

    const allProducts: Product[] = [];

    for (const path in modules) {
      // 跳过非国家文件
      if (!path.match(/ranking_data_(SG|MY|TH|VN)\.json$/)) {
        continue;
      }

      try {
        const response = await fetch(path);
        const data = await response.json() as RawExcelProduct[];

        for (const raw of data) {
          const product = convertToProduct(raw);
          allProducts.push(product);
        }
      } catch (error) {
        console.error(`Failed to load ${path}:`, error);
      }
    }

    return allProducts;
  } catch (error) {
    console.error('Failed to load ranking data:', error);
    return [];
  }
}

/**
 * 加载所有真实数据（合并商品机会和榜单数据）
 */
export async function loadAllRealData(): Promise<Product[]> {
  const [productOpportunity, rankingData] = await Promise.all([
    loadProductOpportunityData(),
    loadRankingData(),
  ]);

  // 合并数据并去重（基于 ID）
  const allProducts = [...productOpportunity, ...rankingData];
  const uniqueProducts = Array.from(
    new Map(allProducts.map(p => [p.id, p])).values()
  );

  console.log(`Loaded ${uniqueProducts.length} unique products from real data`);
  return uniqueProducts;
}

/**
 * 按国家加载数据
 */
export async function loadRealDataByCountry(country: 'SG' | 'MY' | 'TH' | 'VN'): Promise<Product[]> {
  try {
    const paths = [
      `/src/data/excel_import/product_opportunity_${country}.json`,
      `/src/data/excel_import/ranking_data_${country}.json`,
    ];

    const allProducts: Product[] = [];

    for (const path of paths) {
      try {
        const response = await fetch(path);
        const data = await response.json() as RawExcelProduct[];

        for (const raw of data) {
          const product = convertToProduct(raw);
          allProducts.push(product);
        }
      } catch (error) {
        console.error(`Failed to load ${path}:`, error);
      }
    }

    console.log(`Loaded ${allProducts.length} products for ${country}`);
    return allProducts;
  } catch (error) {
    console.error(`Failed to load data for ${country}:`, error);
    return [];
  }
}

/**
 * 获取数据统计信息
 */
export function getRealDataStats() {
  return {
    totalRecords: 17084,
    productOpportunity: 10684,
    rankingData: 6400,
    byCountry: {
      SG: { product: 1563, ranking: 1600, total: 3163 },
      MY: { product: 5556, ranking: 1600, total: 7156 },
      TH: { product: 1554, ranking: 1600, total: 3154 },
      VN: { product: 2011, ranking: 1600, total: 3611 },
    },
  };
}

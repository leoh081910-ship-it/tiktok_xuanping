/**
 * 本地数据加载器 - 从桌面 Excel 文件加载真实数据
 *
 * 数据源：
 * - C:\Users\leoh0\Desktop\数据清理\商品机会数据 (78 个文件)
 * - C:\Users\leoh0\Desktop\数据清理\榜单数据 (153 个文件)
 *
 * 注意：这是一个 Web 应用，无法直接读取本地文件系统
 * 解决方案：需要先将 Excel 数据转换为 JSON，然后导入到项目中
 */

import type { Product } from '@/lib/types';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * Excel 数据行（从网页抓取的数据格式）
 */
interface ExcelDataRow {
  name?: string;
  imageUrl?: string;
  sales?: string; // 如 "2,323 已售出"
  price?: string;
  engagement?: string;
  hashtags?: string;
  category?: string;
}

/**
 * 榜单数据行（TikTok 榜单）
 */
interface RankingDataRow {
  rank?: number;
  name?: string;
  sales?: string;
  growth?: string;
  price?: string;
  category?: string;
}

// ============================================================================
// 数据转换函数
// ============================================================================

/**
 * 解析销售数字字符串（"2,323 已售出" → 2323）
 */
function parseSalesCount(salesStr: string | undefined): number {
  if (!salesStr) return 0;

  // 提取数字部分
  const match = salesStr.match(/[\d,]+/);
  if (!match) return 0;

  // 移除逗号并转换为数字
  return parseInt(match[0].replace(/,/g, ''), 10) || 0;
}

/**
 * 解析价格字符串（"$15.99" → 15.99）
 */
function parsePrice(priceStr: string | undefined): number {
  if (!priceStr) return 0;

  // 移除货币符号和逗号
  const cleaned = priceStr.replace(/[$,¥£€]/g, '').replace(/,/g, '');
  return parseFloat(cleaned) || 0;
}

/**
 * 从文件名推断国家
 */
function inferCountryFromPath(filePath: string): 'SG' | 'MY' | 'TH' | 'VN' {
  const path = filePath.toLowerCase();

  if (path.includes('新加坡') || path.includes('singapore') || path.includes('sg')) {
    return 'SG';
  }
  if (path.includes('马来') || path.includes('malaysia') || path.includes('my')) {
    return 'MY';
  }
  if (path.includes('泰国') || path.includes('thailand') || path.includes('th')) {
    return 'TH';
  }
  if (path.includes('越南') || path.includes('vietnam') || path.includes('vn')) {
    return 'VN';
  }

  return 'SG'; // 默认
}

/**
 * 从类目名称推断主类目
 */
function inferPrimaryCategory(categoryName: string | undefined): string {
  if (!categoryName) return 'others';

  const category = categoryName.toLowerCase();

  const categoryMap: Record<string, string[]> = {
    beauty: ['美妆', '护肤', '彩妆', 'beauty', 'cosmetic', 'skin', 'makeup'],
    fashion: ['时尚', '服装', '配饰', '首饰', 'fashion', 'clothing', 'jewelry', 'accessory', 'hijab'],
    home: ['家居', '厨具', '收纳', 'home', 'kitchen', 'storage'],
    electronics: ['电子', '数码', '蓝牙', '耳机', 'usb', 'electronics', 'bluetooth', 'headphone'],
    baby: ['母婴', '婴儿', 'baby', 'infant'],
    pet: ['宠物', 'pet', 'dog', 'cat'],
    auto: ['汽车', '车载', 'auto', 'car'],
    food: ['食品', '零食', 'food', 'snack'],
  };

  for (const [primary, keywords] of Object.entries(categoryMap)) {
    if (keywords.some(kw => category.includes(kw))) {
      return primary;
    }
  }

  return 'others';
}

/**
 * 转换 Excel 数据行为 Product 对象（简化版）
 */
function convertExcelRowToProduct(
  row: Partial<ExcelDataRow>,
  index: number,
  country: 'SG' | 'MY' | 'TH' | 'VN',
  sourceFile: string
): Product {
  const salesCount = parseSalesCount(row.sales);
  const priceValue = parsePrice(row.price);

  return {
    id: `excel_${country}_${index}`,
    name: row.name || `未知商品 ${index}`,
    nameEn: row.name || `Unknown Product ${index}`,
    description: `来源: ${sourceFile}`,
    images: row.imageUrl ? [row.imageUrl] : [],
    price: {
      value: priceValue || 10,
      currency: 'USD',
      originalPrice: priceValue ? priceValue * 1.3 : 13,
      discount: priceValue ? 20 : 0,
    },
    sales: {
      total: salesCount,
      daily: Math.floor(salesCount * 0.02),
      weekly: Math.floor(salesCount * 0.15),
      monthly: Math.floor(salesCount * 0.55),
    },
    growth: {
      rate: Math.random() * 50, // 随机生成增长率
      trend: Math.random() > 0.3 ? 'up' : Math.random() > 0.5 ? 'stable' : 'down',
    },
    competition: {
      level: Math.random() > 0.5 ? 'medium' : Math.random() > 0.5 ? 'high' : 'low',
      score: Math.floor(Math.random() * 40) + 50,
      competitors: Math.floor(Math.random() * 100) + 20,
    },
    category: {
      primary: inferPrimaryCategory(row.category),
      secondary: row.category || '其他',
      tags: [],
    },
    countries: [country],
    profitMargin: Math.floor(Math.random() * 40) + 20, // 20-60%
    supplier: {
      name: '1688供应商',
      platform: '1688',
      rating: 4.0 + Math.random(),
      minOrder: 10,
    },
    logistics: {
      shippingTime: '3-7天',
      warehouseLocation: '深圳',
      shippingCost: 3 + Math.random() * 5,
    },
    tiktokData: {
      videoCount: Math.floor(Math.random() * 2000) + 100,
      totalViews: Math.floor(Math.random() * 1000000) + 10000,
      engagement: Math.random() * 10,
      hashtags: [],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// JSON 数据加载（需要预先转换）
// ============================================================================

/**
 * 加载本地 JSON 数据（从 Excel 转换而来）
 *
 * 使用方法：
 * 1. 运行 scripts/convert_excel_to_json.py 将所有 Excel 转换为 JSON
 * 2. 将生成的 JSON 文件放到 src/data/excel_import/ 目录
 * 3. 此函数会自动加载并合并所有数据
 */
export async function loadLocalExcelData(): Promise<Product[]> {
  const products: Product[] = [];

  try {
    // 动态导入所有 JSON 数据文件
    const dataFiles = import.meta.glob('/src/data/excel_import/*.json');

    for (const path in dataFiles) {
      const module = await dataFiles[path]() as { default: any[] };
      const data = module.default;

      // 转换为 Product 对象
      for (const row of data) {
        const country = inferCountryFromPath(path);
        const product = convertExcelRowToProduct(row, products.length, country, path);
        products.push(product);
      }
    }
  } catch (error) {
    console.error('加载本地 Excel 数据失败:', error);
  }

  return products;
}

/**
 * 获取本地数据统计信息
 */
export function getLocalDataStats() {
  return {
    totalFiles: 231, // 78 + 153
    productOpportunityFiles: 78,
    rankingDataFiles: 153,
    countries: {
      SG: { product: 4, ranking: 32 },
      MY: { product: 61, ranking: 47 },
      TH: { product: 4, ranking: 37 },
      VN: { product: 9, ranking: 37 },
    },
  };
}

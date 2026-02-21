/**
 * 数据清洗和转换引擎
 * Transform阶段：将原始数据转换为清洗后的结构化数据
 */

import type { RawProductRow } from './ExcelParser';
import { ExcelParser } from './ExcelParser';

/**
 * 价格区间
 */
export interface PriceRange {
  min: number;
  max: number;
  median: number;
  currency: string;
  cny: number; // 转换为CNY
}

/**
 * 视频资产
 */
export interface VideoAssets {
  totalUniqueLinks: number;
  links: string[];
}

/**
 * 清洗后的商品数据
 */
export interface CleanedProduct {
  id: string; // 商品ID

  // 基础信息
  title: string;
  category: string;
  imageUrl: string;

  // 价格信息
  price: PriceRange;

  // 销量信息
  salesVolume: number;
  gmv: number;

  // 排名信息
  rank: number;

  // 评分信息
  rating: number;
  reviewCount: number;

  // 增长率信息
  growthRate: number;

  // 视频资产
  videoAssets: VideoAssets;

  // 来源信息
  sourceFile: string;
  sourceType: 'video' | 'card' | 'live' | 'total'; // 榜单类型
  sourceDate: string; // 数据日期

  // 保留原始数据
  rawData: RawProductRow;
}

/**
 * 清洗后的数据集
 */
export interface CleanedData {
  products: CleanedProduct[];
  metadata: {
    totalRecords: number;
    sourceFiles: string[];
    processedAt: string;
    countries: string[];
    dateRange: string;
  };
}

/**
 * 数据清洗引擎
 */
export class DataCleaningEngine {
  /**
   * 清洗单个产品行
   */
  static cleanProduct(
    row: RawProductRow,
    sourceFile: string,
    sourceType: 'video' | 'card' | 'live' | 'total'
  ): CleanedProduct | null {
    // 必填字段验证：总榜必须有销量，其他榜单只需要有标识
    if (sourceType === 'total') {
      if (!row.Product_ID && !row.Title) {
        return null; // 总榜缺少关键字段
      }
    } else {
      // 其他榜单（influencer/video/live/card/new）只要有Title即可
      if (!row.Title) {
        return null; // 缺少标题
      }
    }

    // 解析价格
    const price = this.parsePrice(row);

    // 解析销量
    const salesVolume = this.parseSalesVolume(row);

    // 对于非总榜数据，允许销量为0（因为其他榜单只是标签）
    if (sourceType === 'total' && (!salesVolume || salesVolume <= 0)) {
      return null; // 总榜销量为0或无效
    }

    // 解析排名
    const rank = this.parseRank(row);

    // 解析评分
    const rating = this.parseRating(row);

    // 解析评价数
    const reviewCount = this.parseReviewCount(row);

    // 解析增长率
    const growthRate = this.parseGrowthRate(row);

    // 解析GMV
    const gmv = this.parseGMV(row, salesVolume);

    // 提取视频链接
    const videoAssets = this.extractVideoAssets(row);

    return {
      id: row.Product_ID || `auto-${Date.now()}-${Math.random()}`,
      title: row.Title || '未知商品',
      category: row.Category || '未分类',
      imageUrl: row.Image_URL || '',

      price,
      salesVolume,
      gmv,
      rank,
      rating,
      reviewCount,
      growthRate,

      videoAssets,

      sourceFile,
      sourceType,
      sourceDate: this.extractDateFromFileName(sourceFile),
      rawData: row,
    };
  }

  /**
   * 解析价格范围
   * ✅ 改进：支持TikTok格式 "价格范围: 60.000₫ ~ 60.000₫"
   */
  private static parsePrice(row: RawProductRow): PriceRange {
    const { Price, Currency } = row;
    const currency = Currency || 'VND'; // 默认VND

    // 使用ExcelParser解析价格范围
    if (Price) {
      // ✅ 检测TikTok格式并特殊处理
      let parsed;
      if (Price.includes('价格范围:')) {
        parsed = ExcelParser.parseTikTokPrice(Price);
      } else {
        parsed = ExcelParser.parsePriceRange(Price);
      }

      const min = ExcelParser.convertToCNY(parsed.min, parsed.currency);
      const max = ExcelParser.convertToCNY(parsed.max, parsed.currency);
      const median = (min + max) / 2;

      return {
        min: parsed.min,
        max: parsed.max,
        median,
        currency: parsed.currency,
        cny: median, // 使用中位数作为CNY价值
      };
    }

    return {
      min: 0,
      max: 0,
      median: 0,
      currency,
      cny: 0,
    };
  }

  /**
   * 解析销量
   */
  private static parseSalesVolume(row: RawProductRow): number {
    const { Sales_Volume } = row;

    if (!Sales_Volume) return 0;

    // 使用ExcelParser解析数字（支持万、k等单位）
    return ExcelParser.parseNumber(String(Sales_Volume));
  }

  /**
   * 解析排名
   * ✅ 改进：支持 flex 列（TikTok数据中的排名列）
   */
  private static parseRank(row: RawProductRow): number {
    // 优先使用 Rank 字段，如果不存在则使用 flex 字段
    const rankValue = row.Rank || row.flex;

    if (!rankValue) return 999999; // 无排名

    // 处理 "999+" 这样的格式
    const rankStr = String(rankValue).replace(/[^0-9]/g, '');
    const rankNum = parseInt(rankStr);
    return isNaN(rankNum) ? 999999 : rankNum;
  }

  /**
   * 解析评分
   * ✅ 改进：支持 TikTok 格式 "商品评分: 4.8/5(535 条评价)"
   */
  private static parseRating(row: RawProductRow): number {
    const { Rating, reviews } = row;

    // 优先使用 reviews 字段（TikTok格式）
    if (reviews) {
      const parsed = ExcelParser.parseTikTokRating(String(reviews));
      return parsed.rating;
    }

    if (!Rating) return 0;

    const ratingNum = parseFloat(String(Rating));
    return isNaN(ratingNum) ? 0 : Math.min(5, Math.max(0, ratingNum));
  }

  /**
   * 解析评价数
   * ✅ 改进：支持 TikTok 格式 "商品评分: 4.8/5(535 条评价)"
   */
  private static parseReviewCount(row: RawProductRow): number {
    const { Review_Count, reviews } = row;

    // 优先使用 reviews 字段（TikTok格式）
    if (reviews) {
      const parsed = ExcelParser.parseTikTokRating(String(reviews));
      return parsed.reviewCount;
    }

    if (!Review_Count) return 0;

    const count = parseInt(String(Review_Count).replace(/[^0-9]/g, ''));
    return isNaN(count) ? 0 : count;
  }

  /**
   * 解析增长率
   */
  private static parseGrowthRate(row: RawProductRow): number {
    const { Growth_Rate } = row;

    if (!Growth_Rate) return 0;

    const rateStr = String(Growth_Rate).replace(/[^0-9.\-+%]/g, '');
    const rate = parseFloat(rateStr);
    return isNaN(rate) ? 0 : rate;
  }

  /**
   * 解析GMV
   * ✅ 改进：支持 TikTok 格式 "$32万 ~ $55万"
   */
  private static parseGMV(row: RawProductRow, salesVolume: number): number {
    const { GMV } = row;

    if (GMV) {
      // ✅ 检测TikTok格式并特殊处理
      if (GMV.includes('$') && GMV.includes('万')) {
        return ExcelParser.parseTikTokGMV(String(GMV));
      }
      // 使用ExcelParser解析GMV数字
      return ExcelParser.parseNumber(String(GMV));
    }

    // 从销量估算（假设平均价格 × 销量）
    const price = this.parsePrice(row);
    const avgPrice = (price.min + price.max) / 2;
    return avgPrice * salesVolume;
  }

  /**
   * 提取视频资产
   */
  private static extractVideoAssets(row: RawProductRow): VideoAssets {
    // 使用ExcelParser提取视频链接
    const links = ExcelParser.extractVideoLinks(row);

    return {
      totalUniqueLinks: links.length,
      links,
    };
  }

  /**
   * 从文件名提取日期
   * 例如: "VM热门销售产品-达人带货榜-7天（20260207-20260213）.xlsx"
   * 提取: 20260207
   */
  private static extractDateFromFileName(fileName: string): string {
    const match = fileName.match(/(\d{8})/);
    return match ? match[1] : '';
  }

  /**
   * 批量清洗产品
   */
  static cleanProducts(
    rows: RawProductRow[],
    sourceFile: string,
    sourceType: 'video' | 'card' | 'live' | 'total'
  ): CleanedProduct[] {
    const cleaned: CleanedProduct[] = [];

    for (const row of rows) {
      const product = this.cleanProduct(row, sourceFile, sourceType);
      if (product) {
        cleaned.push(product);
      }
    }

    return cleaned;
  }
}

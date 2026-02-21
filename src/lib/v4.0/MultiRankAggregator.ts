/**
 * 多榜单关联引擎
 * Plan C: 总榜为骨架，其他榜单为标签
 * 避免销量虚高和商机误判
 */

import type { RawProductRow } from './ExcelParser';

/**
 * 榜单类型
 * ✅ 新增：gmv(GMV榜)、surge(飙升榜)、opportunity(商品机会榜)
 * ✅ 新增：keyword(关键词榜单)
 */
export type RankType = 'influencer' | 'video' | 'live' | 'card' | 'new' | 'total' | 'gmv' | 'surge' | 'opportunity' | 'keyword';

/**
 * 榜单数据（解析后的单个榜单）
 */
export interface ParsedRankData {
  fileName: string;        // 例如："VM热门销售产品-达人带货榜-7天.xlsx"
  rankType: RankType;      // 'influencer' | 'video' | 'live' | 'card' | 'new' | 'total'
  dateRange: string;       // '7天' | '28天'
  products: RankedProduct[];
}

/**
 * 排名产品（单个榜单中的产品）
 */
export interface RankedProduct {
  title: string;           // 产品标题（唯一关联键）
  rank?: number;           // 排名（undefined 表示未上榜或数据缺失）
  salesVolume?: number;   // 销量（如果有）
  gmv?: number;           // GMV（如果有）
  rating?: number;        // 评分（如果有）
  reviewCount?: number;   // 评价数（如果有）
  imageUrl?: string;     // 图片URL（如果有）
  category?: string;     // 类目（如果有）
  price?: string | PriceRange;  // 价格（字符串或已解析的对象）
  growthRate?: number;   // 增长率（如果有）
  opportunityScore?: number;  // ✅ 新增：机会分数（商品机会榜特有）
  videoLinks?: string[];  // 视频链接（如果有）

  // ✅ TikTok榜单特有字段
  shopName?: string;      // 店铺名称
  shopIcon?: string;      // 店铺图标
  clicks?: number;        // 点击量
  clickRate?: number;     // 点击率
  similarProductCount?: number;  // 同类商品数量

  // ✅ 新增：关键词榜单特有字段
  keywordSearchVolume?: number;    // 关键词搜索量
  keywordCompetition?: number;     // 关键词竞争度
  keywordOpportunityScore?: number; // 关键词机会分数
  keywordClickCount?: number;      // 关键词商品点击数
  keywordSalesIndex?: number;      // 关键词SKU销售指数
  keywordType?: 'high_potential' | 'rising' | 'top_search'; // 关键词类型
}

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
 * 聚合产品（关联后的产品）
 */
export interface AggregatedProduct {
  title: string;           // 产品标题（唯一ID）

  // === 总榜数据（主数据源）===
  totalRank: number | null;
  totalSales: number | null;
  totalGMV: number | null;
  rating: number | null;
  reviewCount: number | null;
  imageUrl: string | null;
  category: string | null;
  price: PriceRange | null;

  // === 其他榜单数据（属性标签）===
  influencerRank: number | null;   // 达人榜排名（如果存在）
  videoRank: number | null;        // 视频榜排名（如果存在）
  liveRank: number | null;         // 直播榜排名（如果存在）
  cardRank: number | null;         // 商品卡榜排名（如果存在）
  newRank: number | null;          // 新品榜排名（如果存在）

  // === ✅ 新增榜单数据 ===
  gmvRank: number | null;          // GMV排行榜排名
  gmvValue: number | null;         // GMV数值
  surgeRank: number | null;        // 飙升榜排名
  surgeRate: number | null;        // 飙升率/增长率
  opportunityRank: number | null;  // 商品机会榜排名
  opportunityScore: number | null; // 商品机会分数

  // === ✅ 新增：关键词榜单数据 ===
  keywordRank?: number;            // 关键词排名
  keywordSearchVolume?: number;    // 关键词搜索量
  keywordCompetition?: number;     // 关键词竞争度(在售商品数)
  keywordOpportunityScore?: number; // 关键词机会分数
  keywordType?: 'high_potential' | 'rising' | 'top_search'; // 关键词类型

  // === 渠道表现分析 ===
  channelPerformance: ChannelPerformance;

  // === 来源信息 ===
  sourceFiles: string[];  // 来自哪些文件
  sourceDate: string;
  sourceTags?: string[];  // 来源标签（如：['总榜', '达人榜']）

  // === 视频资产 ===
  videoLinks?: string[];   // 视频链接数组

  // === TikTok榜单特有字段 ===
  shopName?: string;      // 店铺名称
  shopIcon?: string;      // 店铺图标
  clicks?: number;        // 点击量
  clickRate?: number;     // 点击率
  similarProductCount?: number;  // 同类商品数量

  // === 原始数据引用（可选）===
  rawData?: any;           // 原始行数据，用于调试
}

/**
 * 渠道表现
 * ✅ 新增：gmv、surge、opportunity渠道
 */
export interface ChannelPerformance {
  // 各渠道排名（null表示未上榜）
  influencerRank: number | null;
  videoRank: number | null;
  liveRank: number | null;
  cardRank: number | null;
  newRank: number | null;
  gmvRank: number | null;          // ✅ GMV榜
  surgeRank: number | null;        // ✅ 飙升榜
  opportunityRank: number | null;  // ✅ 商品机会榜

  // 各渠道表现评分（0-100）
  influencerScore: number;
  videoScore: number;
  liveScore: number;
  cardScore: number;
  newScore: number;
  gmvScore: number;                // ✅ GMV评分
  surgeScore: number;              // ✅ 飙升评分
  opportunityScore: number;        // ✅ 机会评分

  // 最强渠道
  bestChannel: 'total' | 'influencer' | 'video' | 'live' | 'card' | 'new' | 'gmv' | 'surge' | 'opportunity';
  bestScore: number;
}

/**
 * 八维度评分结果
 */
export interface ProductScores {
  productId: string;

  // 八维度评分（0-100）
  socialBuzz: number;        // 社交爆火 (25%)
  priceArbitrage: number;    // 价差套利 (20%)
  marketValidation: number;  // 市场验证 (15%)
  visualTrendMatch: number;  // 视觉趋势 (10%)
  videoEngagement: number;   // 视频互动 (10%)
  priceCompetitiveness: number; // 价格竞争力 (10%)
  growthPotential: number;   // 增长潜力 (5%)
  reviewQuality: number;     // 评价质量 (5%)

  // 综合评分
  totalScore: number;
}

/**
 * 商机类型
 */
export type OpportunityType =
  | 'dark_horse'       // 黑马：高增长、低竞争
  | 'blue_ocean'       // 蓝海：低竞争、高评分
  | 'red_ocean'        // 红海：高销量、高竞争
  | 'live_driven';     // 直播驱动：高直播占比

/**
 * 商机分层结果
 */
export interface OpportunityLayer {
  opportunityType: OpportunityType;
  confidence: number;        // 置信度 (0-100)
  actionItems: string[];     // 行动建议
  reasoning: string;         // 推理依据
}

/**
 * 多榜单关联引擎
 */
export class MultiRankAggregator {
  /**
   * 从文件名检测榜单类型
   * ✅ 新增：gmv(GMV榜)、surge(飙升榜)、opportunity(商品机会榜)
   * ✅ 新增：keyword(关键词榜单)
   */
  static detectRankType(fileName: string): RankType {
    if (fileName.includes('达人带货榜')) return 'influencer';
    if (fileName.includes('视频榜')) return 'video';
    if (fileName.includes('直播榜')) return 'live';
    if (fileName.includes('商品卡榜')) return 'card';
    if (fileName.includes('新品榜')) return 'new';
    if (fileName.includes('总榜')) return 'total';
    // ✅ 新增榜单类型检测
    if (fileName.includes('GMV榜') || fileName.includes('gmv')) return 'gmv';
    if (fileName.includes('飙升榜') || fileName.includes('surge')) return 'surge';
    if (fileName.includes('机会榜') || fileName.includes('opportunity') || fileName.includes('商品机会')) return 'opportunity';
    // ✅ 新增：关键词榜单检测
    if (fileName.includes('Term') || fileName.includes('关键词') || fileName.includes('搜索词')) return 'keyword';
    throw new Error(`Unknown rank type: ${fileName}`);
  }

  /**
   * 从文件名检测日期范围
   */
  static detectDateRange(fileName: string): string {
    if (fileName.includes('7天')) return '7天';
    if (fileName.includes('28天')) return '28天';
    return '未知';
  }

  /**
   * 标题标准化（用于匹配）
   * ✅ 归一化处理：统一空格、移除标点、转小写
   * 这样可以匹配标题略有差异的同一产品（如标点不同、多空格等）
   */
  static normalizeTitle(title: string | undefined | null): string {
    if (!title) return '';
    return String(title)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ')  // 统一空格
      .replace(/[!"#$%&'()*+,./:;<=>?@[\]^_`{|}~]/g, '')  // 移除ASCII标点
      .replace(/[„"«»''""‹›]/g, '')  // 移除各种引号
      .replace(/[–—]/g, ' ')  // 替换破折号为空格
      .trim();
  }

  /**
   * 图片URL标准化（用于匹配）
   * 提取图片URL的核心标识部分
   */
  static normalizeImageUrl(url: string | undefined | null): string {
    if (!url) return '';
    try {
      // 移除查询参数，只保留路径
      const urlObj = new URL(String(url));
      return urlObj.pathname.toLowerCase();
    } catch {
      return String(url).toLowerCase().split('?')[0];
    }
  }

  /**
   * 为产品生成来源标签
   * ✅ 新增：GMV榜、飙升榜、商品机会榜标签
   */
  private static generateSourceTags(product: AggregatedProduct): string[] {
    const tags: string[] = [];
    if (product.totalRank) tags.push('总榜');
    if (product.influencerRank) tags.push('达人榜');
    if (product.videoRank) tags.push('视频榜');
    if (product.liveRank) tags.push('直播榜');
    if (product.cardRank) tags.push('商品卡榜');
    if (product.newRank) tags.push('新品榜');
    // ✅ 新增榜单标签
    if (product.gmvRank) tags.push('GMV榜');
    if (product.surgeRank) tags.push('飙升榜');
    if (product.opportunityRank) tags.push('机会榜');
    return tags;
  }

  /**
   * 关联多个榜单数据（Plan C核心算法）
   * ✅ 增强：自适应选择主榜单（不强制使用 totalData）
   * ✅ 增强：支持多个相同类型榜单的合并（例如多个 total 榜单）
   * ✅ 增强：支持GMV榜、飙升榜、商品机会榜
   * ✅ 增强：支持关键词榜单
   */
  static aggregateRankData(
    influencerData: ParsedRankData,
    videoData: ParsedRankData,
    liveData: ParsedRankData,
    cardData: ParsedRankData,
    newData: ParsedRankData,
    totalData: ParsedRankData,
    gmvData?: ParsedRankData,           // ✅ 新增：GMV榜
    surgeData?: ParsedRankData,         // ✅ 新增：飙升榜
    opportunityData?: ParsedRankData,   // ✅ 新增：商品机会榜
    keywordData?: ParsedRankData        // ✅ 新增：关键词榜单
  ): AggregatedProduct[] {

    // 🔍 修复：自适应选择主榜单
    // 主榜单优先级：total > influencer > video > card > live > new
    // 辅助榜单：gmv、surge、opportunity（不作为主榜单，只作为标签补充）
    const primaryRankDataList = [
      { type: 'total' as const, data: totalData },
      { type: 'influencer' as const, data: influencerData },
      { type: 'video' as const, data: videoData },
      { type: 'card' as const, data: cardData },
      { type: 'live' as const, data: liveData },
      { type: 'new' as const, data: newData },
    ];

    // 辅助榜单（仅用于数据补充，不作为主榜单）
    const auxiliaryRankDataList = [
      { type: 'gmv' as const, data: gmvData },
      { type: 'surge' as const, data: surgeData },
      { type: 'opportunity' as const, data: opportunityData },
      { type: 'keyword' as const, data: keywordData }, // ✅ 新增：关键词榜单
    ].filter(r => r.data && r.data.products.length > 0); // 只保留有数据的辅助榜单

    // 合并所有榜单用于后续处理
    const rankDataList = [
      ...primaryRankDataList,
      ...auxiliaryRankDataList.map(r => ({ ...r, data: r.data! })),
    ];

    // 找到产品数量最多的非空主榜单作为主榜单
    let primaryRank = primaryRankDataList.find(r => r.data.products.length > 0);

    // 如果所有榜单都为空，返回空数组
    if (!primaryRank) {
      console.warn('[MultiRankAggregator] 所有榜单都为空');
      return [];
    }

    console.log(`[MultiRankAggregator] 选择主榜单: ${primaryRank.type} (${primaryRank.data.products.length} 个产品)`);

    // 🔍 统计每个榜单的视频链接数量和图片URL数量
    for (const rank of rankDataList) {
      if (rank.data.products.length > 0) {
        const videoLinkCount = rank.data.products.filter(p => p.videoLinks && p.videoLinks.length > 0).length;
        const totalLinks = rank.data.products.reduce((sum, p) => sum + (p.videoLinks?.length || 0), 0);
        const imageCount = rank.data.products.filter(p => p.imageUrl).length;
        console.log(`[MultiRankAggregator] ${rank.type} 榜单: ${videoLinkCount} 个产品有视频链接(${totalLinks}个), ${imageCount} 个产品有图片`);

        // 输出第一个有图片的产品URL作为示例
        const firstWithImage = rank.data.products.find(p => p.imageUrl);
        if (firstWithImage) {
          console.log(`[MultiRankAggregator] ${rank.type} 榜单第一张图片URL:`, firstWithImage.imageUrl);
        }
      }
    }

    // 1. 构建多维度映射
    // 主Map: 归一化标题 → 产品
    const map = new Map<string, AggregatedProduct>();
    // 备选Map: 归一化图片URL → 产品（用于标题匹配失败时）
    const imageUrlMap = new Map<string, AggregatedProduct>();

    // 2. 遍历主榜单数据（数据源骨架）
    for (const product of primaryRank.data.products) {
      const title = this.normalizeTitle(product.title);
      const imageKey = this.normalizeImageUrl(product.imageUrl);
      
      // 检查是否已存在（按标题或图片）
      let existingProduct = map.get(title);
      if (!existingProduct && imageKey) {
        existingProduct = imageUrlMap.get(imageKey);
        if (existingProduct) {
          console.log(`[MultiRankAggregator] 图片去重: "${product.title.slice(0, 30)}..." 与 "${existingProduct.title.slice(0, 30)}..." 图片相同`);
        }
      }
      
      if (!existingProduct) {
        // 根据主榜单类型初始化数据
        const aggregated: AggregatedProduct = {
          title: product.title,
          // 总榜数据初始化为null
          totalRank: null,
          totalSales: null,
          totalGMV: null,
          // ✅ 修复：使用 ?? 而不是 ||，保留 0 值
          rating: product.rating ?? null,
          reviewCount: product.reviewCount ?? null,
          imageUrl: product.imageUrl ?? null,
          category: product.category ?? null,
          price: product.price ? this.parsePriceRange(product.price) : null,
          // 其他榜单初始化为null（后续填充）
          influencerRank: null,
          videoRank: null,
          liveRank: null,
          cardRank: null,
          newRank: null,
          // ✅ 新增榜单字段
          gmvRank: null,
          gmvValue: null,
          surgeRank: null,
          surgeRate: null,
          opportunityRank: null,
          opportunityScore: null,
          channelPerformance: {
            influencerRank: null,
            videoRank: null,
            liveRank: null,
            cardRank: null,
            newRank: null,
            gmvRank: null,          // ✅ 新增
            surgeRank: null,        // ✅ 新增
            opportunityRank: null,  // ✅ 新增
            influencerScore: 0,
            videoScore: 0,
            liveScore: 0,
            cardScore: 0,
            newScore: 0,
            gmvScore: 0,            // ✅ 新增
            surgeScore: 0,          // ✅ 新增
            opportunityScore: 0,    // ✅ 新增
            bestChannel: 'total',
            bestScore: 0,
          },
          sourceFiles: [primaryRank.data.fileName],
          sourceDate: primaryRank.data.dateRange,
          // ✅ 新增：保留视频链接
          videoLinks: product.videoLinks ? [...product.videoLinks] : [],
          // TikTok榜单特有字段
          shopName: product.shopName,
          shopIcon: product.shopIcon,
          clicks: product.clicks,
          clickRate: product.clickRate,
          similarProductCount: product.similarProductCount,
        };

        // 根据主榜单类型填充对应字段
        if (primaryRank.type === 'total') {
          aggregated.totalRank = product.rank ?? null;
          aggregated.totalSales = product.salesVolume || null;
          aggregated.totalGMV = product.gmv || null;
        } else if (primaryRank.type === 'influencer') {
          aggregated.influencerRank = product.rank ?? null;
        } else if (primaryRank.type === 'video') {
          aggregated.videoRank = product.rank ?? null;
        } else if (primaryRank.type === 'live') {
          aggregated.liveRank = product.rank ?? null;
        } else if (primaryRank.type === 'card') {
          aggregated.cardRank = product.rank ?? null;
        } else if (primaryRank.type === 'new') {
          aggregated.newRank = product.rank ?? null;
        } else if (primaryRank.type === 'gmv') {
          // ✅ 新增：GMV榜
          aggregated.gmvRank = product.rank ?? null;
          aggregated.gmvValue = product.gmv ?? null;
        } else if (primaryRank.type === 'surge') {
          // ✅ 新增：飙升榜
          aggregated.surgeRank = product.rank ?? null;
          aggregated.surgeRate = product.growthRate ?? null;
        } else if (primaryRank.type === 'opportunity') {
          // ✅ 新增：商品机会榜
          aggregated.opportunityRank = product.rank ?? null;
          // 优先使用 opportunityScore 字段，如果没有则使用 rating
          aggregated.opportunityScore = product.opportunityScore ?? product.rating ?? null;
        }

        map.set(title, aggregated);
        // 同时添加到图片映射（如果有图片URL）
        if (imageKey) {
          imageUrlMap.set(imageKey, aggregated);
        }
      }
    }

    console.log(`[MultiRankAggregator] 主榜单构建完成，共 ${map.size} 个产品（按标题），图片映射 ${imageUrlMap.size} 个`);

    // 🔍 统计初始化后的视频链接数量
    let initialVideoLinkCount = 0;
    let initialTotalLinks = 0;
    for (const [title, product] of map) {
      if (product.videoLinks && product.videoLinks.length > 0) {
        initialVideoLinkCount++;
        initialTotalLinks += product.videoLinks.length;
      }
    }
    console.log(`[MultiRankAggregator] 初始化后: ${initialVideoLinkCount} 个产品有视频链接，共 ${initialTotalLinks} 个链接`);

    // 3. 合并其他榜单数据（包括同类型的其他榜单）
    // ✅ 修复：不再跳过同类型榜单，而是全部合并
    for (const rank of rankDataList) {
      // 跳过空榜单
      if (rank.data.products.length === 0) {
        console.log(`[MultiRankAggregator] 跳过空榜单: ${rank.type}`);
        continue;
      }

      // ✅ 重要：即使是主榜单类型，也要合并数据（因为可能有多个相同类型的文件）
      // 只是如果是主榜单本身，跳过以避免重复处理
      if (rank.type === primaryRank.type && rank.data.fileName === primaryRank.data.fileName) {
        console.log(`[MultiRankAggregator] 跳过主榜单本身: ${rank.type}`);
        continue;
      }

      // 合并榜单数据（传递 imageUrlMap 用于多维度匹配）
      this.mergeRankTags(map, imageUrlMap, rank.data, rank.type);
    }

    // 4. 计算渠道表现
    for (const [title, product] of map) {
      product.channelPerformance = this.calculateChannelPerformance(product);
    }

    // 🔍 统计最终的视频链接数量
    let finalVideoLinkCount = 0;
    let finalTotalLinks = 0;
    for (const [title, product] of map) {
      if (product.videoLinks && product.videoLinks.length > 0) {
        finalVideoLinkCount++;
        finalTotalLinks += product.videoLinks.length;
      }
    }
    console.log(`[MultiRankAggregator] ✅ 关联完成，共 ${map.size} 个产品`);
    console.log(`[MultiRankAggregator] 最终: ${finalVideoLinkCount} 个产品有视频链接，共 ${finalTotalLinks} 个链接`);

    // ✅ 按 GMV 排序（降序）
    const result = Array.from(map.values());
    result.sort((a, b) => (b.totalGMV || 0) - (a.totalGMV || 0));

    // ✅ 生成来源标签
    for (const product of result) {
      const sourceTags = this.generateSourceTags(product);
      (product as any).sourceTags = sourceTags;
    }

    console.log(`[MultiRankAggregator] 已按 GMV 排序，前10名产品:`);
    result.slice(0, 10).forEach((p, i) => {
      const tags = (p as any).sourceTags || [];
      console.log(`  ${i + 1}. ${p.title.slice(0, 40)}... GMV: ${p.totalGMV}, 来源: [${tags.join(', ')}]`);
    });

    return result;
  }

  /**
   * ✅ 新增：模糊匹配关键词到产品标题
   * 返回匹配的产品标题，如果没有匹配则返回 null
   */
  private static fuzzyMatchKeywordToProduct(
    keyword: string,
    map: Map<string, AggregatedProduct>
  ): string | null {
    const normalizedKeyword = this.normalizeTitle(keyword);

    // 1. 完全匹配
    if (map.has(normalizedKeyword)) {
      return normalizedKeyword;
    }

    // 2. 包含匹配（关键词包含在产品标题中，或产品标题包含关键词）
    for (const [title, product] of map) {
      const normalizedTitle = this.normalizeTitle(title);

      // 关键词包含在产品标题中
      if (normalizedTitle.includes(normalizedKeyword)) {
        return title;
      }

      // 产品标题包含关键词
      if (normalizedKeyword.includes(normalizedTitle)) {
        return title;
      }

      // 3. 部分匹配（关键词中的主要词出现在标题中）
      const keywordWords = normalizedKeyword.split(/\s+/).filter(w => w.length > 2);
      const titleWords = normalizedTitle.split(/\s+/).filter(w => w.length > 2);

      // 如果关键词中超过50%的词出现在标题中，认为是匹配
      if (keywordWords.length > 0) {
        const matchedWords = keywordWords.filter(kw =>
          titleWords.some(tw => tw.includes(kw) || kw.includes(tw))
        );
        if (matchedWords.length >= keywordWords.length * 0.5) {
          return title;
        }
      }
    }

    return null;
  }

  /**
   * 合并榜单标签
   * ✅ 增强：支持所有榜单类型（包括 total），智能合并销售和GMV数据
   * ✅ 增强：添加不存在的产品（不仅仅更新已存在的）
   * ✅ 增强：关键词榜单通过模糊匹配关联到现有产品
   */
  private static mergeRankTags(
    map: Map<string, AggregatedProduct>,
    imageUrlMap: Map<string, AggregatedProduct>,
    data: ParsedRankData,
    type: 'total' | 'influencer' | 'video' | 'live' | 'card' | 'new' | 'gmv' | 'surge' | 'opportunity' | 'keyword'
  ) {
    let mergedCount = 0;
    let addedCount = 0;
    let unmatchedCount = 0;
    let imageMatchedCount = 0;  // 通过图片匹配成功的数量

    // 调试：记录前3个未匹配的产品
    const unmatchedSamples: string[] = [];

    for (const product of data.products) {
      const title = this.normalizeTitle(product.title);
      const imageKey = this.normalizeImageUrl(product.imageUrl);

      // 🔍 多维度匹配：先按标题，再按图片URL
      let aggregated = map.get(title);
      let matchedByImage = false;
      
      if (!aggregated && imageKey && imageUrlMap.has(imageKey)) {
        aggregated = imageUrlMap.get(imageKey);
        matchedByImage = true;
        imageMatchedCount++;
        if (mergedCount < 3) {
          console.log(`[MultiRankAggregator] ${type} 图片匹配成功: "${product.title.slice(0, 30)}..."`);
        }
      }

      if (aggregated) {
        // ✅ 产品已存在，合并数据
        const aggregated = map.get(title);
        if (!aggregated) continue;

        // ✅ 智能合并：所有榜单都尝试填充 totalSales/totalGMV/rating/reviewCount
        // 如果当前值是 null 或 undefined，则用新数据填充
        if (product.salesVolume !== undefined && product.salesVolume !== null && !aggregated.totalSales) {
          aggregated.totalSales = product.salesVolume;
        }
        if (product.gmv !== undefined && product.gmv !== null && !aggregated.totalGMV) {
          aggregated.totalGMV = product.gmv;
        }
        if (product.rating !== undefined && product.rating !== null && !aggregated.rating) {
          aggregated.rating = product.rating;
        }
        if (product.reviewCount !== undefined && product.reviewCount !== null && !aggregated.reviewCount) {
          aggregated.reviewCount = product.reviewCount;
        }

        // ✅ 智能合并：TikTok特有字段（如果当前值为空，则用新数据填充）
        if (product.shopName && !aggregated.shopName) aggregated.shopName = product.shopName;
        if (product.shopIcon && !aggregated.shopIcon) aggregated.shopIcon = product.shopIcon;
        if (product.clicks !== undefined && product.clicks !== null && !aggregated.clicks) aggregated.clicks = product.clicks;
        if (product.clickRate !== undefined && product.clickRate !== null && !aggregated.clickRate) aggregated.clickRate = product.clickRate;
        if (product.similarProductCount !== undefined && product.similarProductCount !== null && !aggregated.similarProductCount) aggregated.similarProductCount = product.similarProductCount;

        // ✅ 新增：合并视频链接（去重）
        if (product.videoLinks && product.videoLinks.length > 0) {
          if (!aggregated.videoLinks) {
            aggregated.videoLinks = [];
          }
          const beforeCount = aggregated.videoLinks.length;
          for (const link of product.videoLinks) {
            if (!aggregated.videoLinks.includes(link)) {
              aggregated.videoLinks.push(link);
            }
          }
          const afterCount = aggregated.videoLinks.length;
          if (afterCount > beforeCount) {
            console.log(`[MultiRankAggregator] 合并视频链接: ${product.title.slice(0, 30)}... +${afterCount - beforeCount} 个链接`);
          }
        }

        // 根据榜单类型更新对应排名字段
        if (type === 'total') {
          if (!aggregated.totalRank) aggregated.totalRank = product.rank ?? null;
        } else if (type === 'influencer') {
          aggregated.influencerRank = product.rank ?? null;
        } else if (type === 'video') {
          aggregated.videoRank = product.rank ?? null;
        } else if (type === 'live') {
          aggregated.liveRank = product.rank ?? null;
        } else if (type === 'card') {
          aggregated.cardRank = product.rank ?? null;
        } else if (type === 'new') {
          aggregated.newRank = product.rank ?? null;
        } else if (type === 'gmv') {
          // ✅ 新增：GMV榜
          aggregated.gmvRank = product.rank ?? null;
          if (product.gmv !== undefined && product.gmv !== null && !aggregated.gmvValue) {
            aggregated.gmvValue = product.gmv;
          }
        } else if (type === 'surge') {
          // ✅ 新增：飙升榜
          aggregated.surgeRank = product.rank ?? null;
          if (product.growthRate !== undefined && product.growthRate !== null && !aggregated.surgeRate) {
            aggregated.surgeRate = product.growthRate;
          }
        } else if (type === 'opportunity') {
          // ✅ 新增：商品机会榜
          aggregated.opportunityRank = product.rank ?? null;
          // 优先使用 opportunityScore 字段，如果没有则使用 rating
          const score = product.opportunityScore ?? product.rating;
          if (score !== undefined && score !== null && !aggregated.opportunityScore) {
            aggregated.opportunityScore = score;
          }
        } else if (type === 'keyword') {
          // ✅ 新增：关键词榜单
          aggregated.keywordRank = product.rank ?? undefined;
          if (product.keywordSearchVolume !== undefined && product.keywordSearchVolume !== null && !aggregated.keywordSearchVolume) {
            aggregated.keywordSearchVolume = product.keywordSearchVolume;
          }
          if (product.keywordCompetition !== undefined && product.keywordCompetition !== null && !aggregated.keywordCompetition) {
            aggregated.keywordCompetition = product.keywordCompetition;
          }
          if (product.keywordOpportunityScore !== undefined && product.keywordOpportunityScore !== null && !aggregated.keywordOpportunityScore) {
            aggregated.keywordOpportunityScore = product.keywordOpportunityScore;
          }
          if (product.keywordType && !aggregated.keywordType) {
            aggregated.keywordType = product.keywordType;
          }
        }

        // 记录来源文件
        if (!aggregated.sourceFiles.includes(data.fileName)) {
          aggregated.sourceFiles.push(data.fileName);
        }

        // 调试：记录前3个达人榜/视频榜/直播榜的匹配成功产品
        if (mergedCount < 3 && (type === 'influencer' || type === 'video' || type === 'live')) {
          console.log(`[MultiRankAggregator] ✅ ${type} 匹配成功: ${product.title.slice(0, 40)}...，排名: ${product.rank}`);
        }

        mergedCount++;
      } else {
        // ✅ 新增：关键词榜单特殊处理 - 尝试模糊匹配到现有产品
        if (type === 'keyword') {
          const matchedTitle = this.fuzzyMatchKeywordToProduct(product.title, map);
          if (matchedTitle) {
            const aggregated = map.get(matchedTitle);
            if (aggregated) {
              // 更新关键词数据到匹配的产品
              aggregated.keywordRank = product.rank ?? undefined;
              if (product.keywordSearchVolume !== undefined && product.keywordSearchVolume !== null && !aggregated.keywordSearchVolume) {
                aggregated.keywordSearchVolume = product.keywordSearchVolume;
              }
              if (product.keywordCompetition !== undefined && product.keywordCompetition !== null && !aggregated.keywordCompetition) {
                aggregated.keywordCompetition = product.keywordCompetition;
              }
              if (product.keywordOpportunityScore !== undefined && product.keywordOpportunityScore !== null && !aggregated.keywordOpportunityScore) {
                aggregated.keywordOpportunityScore = product.keywordOpportunityScore;
              }
              if (product.keywordType && !aggregated.keywordType) {
                aggregated.keywordType = product.keywordType;
              }
              // 记录来源文件
              if (!aggregated.sourceFiles.includes(data.fileName)) {
                aggregated.sourceFiles.push(data.fileName);
              }
              mergedCount++;
              if (mergedCount <= 3) {
                console.log(`[MultiRankAggregator] ✅ 关键词模糊匹配成功: "${product.title.slice(0, 30)}..." -> "${matchedTitle.slice(0, 30)}..."`);
              }
            }
          } else {
            // 未匹配到产品，记录日志但不添加到列表
            if (unmatchedCount < 3) {
              console.log(`[MultiRankAggregator] ⚠️ 关键词未匹配到产品: "${product.title.slice(0, 30)}..."`);
            }
            unmatchedCount++;
          }
          continue; // 跳过常规添加逻辑
        }

        // ✅ 新增：产品不存在，添加到map（非关键词榜单）
        if (product.videoLinks && product.videoLinks.length > 0) {
          console.log(`[MultiRankAggregator] 新增产品带视频链接: ${product.title.slice(0, 30)}... (${product.videoLinks.length} 个链接)`);
        }
        const aggregated: AggregatedProduct = {
          title: product.title,
          // 总榜数据初始化为null
          totalRank: null,
          totalSales: null,
          totalGMV: null,
          rating: product.rating ?? null,
          reviewCount: product.reviewCount ?? null,
          imageUrl: product.imageUrl ?? null,
          category: product.category ?? null,
          price: product.price ? this.parsePriceRange(product.price) : null,
          // 其他榜单初始化为null（后续填充）
          influencerRank: null,
          videoRank: null,
          liveRank: null,
          cardRank: null,
          newRank: null,
          // ✅ 新增榜单字段
          gmvRank: null,
          gmvValue: null,
          surgeRank: null,
          surgeRate: null,
          opportunityRank: null,
          opportunityScore: null,
          channelPerformance: {
            influencerRank: null,
            videoRank: null,
            liveRank: null,
            cardRank: null,
            newRank: null,
            gmvRank: null,          // ✅ 新增
            surgeRank: null,        // ✅ 新增
            opportunityRank: null,  // ✅ 新增
            influencerScore: 0,
            videoScore: 0,
            liveScore: 0,
            cardScore: 0,
            newScore: 0,
            gmvScore: 0,            // ✅ 新增
            surgeScore: 0,          // ✅ 新增
            opportunityScore: 0,    // ✅ 新增
            bestChannel: 'total',
            bestScore: 0,
          },
          sourceFiles: [data.fileName],
          sourceDate: data.dateRange,
          videoLinks: product.videoLinks ? [...product.videoLinks] : [],
          // TikTok榜单特有字段
          shopName: product.shopName,
          shopIcon: product.shopIcon,
          clicks: product.clicks,
          clickRate: product.clickRate,
          similarProductCount: product.similarProductCount,
        };

        // 根据榜单类型填充对应字段
        if (type === 'total') {
          aggregated.totalRank = product.rank ?? null;
          aggregated.totalSales = product.salesVolume || null;
          aggregated.totalGMV = product.gmv || null;
        } else if (type === 'influencer') {
          aggregated.influencerRank = product.rank ?? null;
        } else if (type === 'video') {
          aggregated.videoRank = product.rank ?? null;
        } else if (type === 'live') {
          aggregated.liveRank = product.rank ?? null;
        } else if (type === 'card') {
          aggregated.cardRank = product.rank ?? null;
        } else if (type === 'new') {
          aggregated.newRank = product.rank ?? null;
        } else if (type === 'gmv') {
          // ✅ 新增：GMV榜
          aggregated.gmvRank = product.rank ?? null;
          aggregated.gmvValue = product.gmv || null;
        } else if (type === 'surge') {
          // ✅ 新增：飙升榜
          aggregated.surgeRank = product.rank ?? null;
          aggregated.surgeRate = product.growthRate || null;
        } else if (type === 'opportunity') {
          // ✅ 新增：商品机会榜
          aggregated.opportunityRank = product.rank ?? null;
          // 优先使用 opportunityScore 字段，如果没有则使用 rating
          aggregated.opportunityScore = product.opportunityScore ?? product.rating ?? null;
        } else if (type === 'keyword') {
          // ✅ 新增：关键词榜单
          aggregated.keywordRank = product.rank ?? undefined;
          aggregated.keywordSearchVolume = product.keywordSearchVolume ?? undefined;
          aggregated.keywordCompetition = product.keywordCompetition ?? undefined;
          aggregated.keywordOpportunityScore = product.keywordOpportunityScore ?? undefined;
          aggregated.keywordType = product.keywordType ?? undefined;
        }

        map.set(title, aggregated);
        // 同时添加到图片映射（如果有图片URL）
        if (imageKey) {
          imageUrlMap.set(imageKey, aggregated);
        }
        addedCount++;

        // 记录未匹配样本（用于调试）
        if (unmatchedSamples.length < 3 && type !== 'total') {
          unmatchedSamples.push(product.title);
        }
        unmatchedCount++;
      }
    }

    // 输出调试信息
    if (type !== 'total' && unmatchedCount > 0) {
      console.log(`[MultiRankAggregator] ⚠️ ${type} 榜单有 ${unmatchedCount} 个产品未匹配到总榜（其中 ${imageMatchedCount} 个通过图片匹配成功）`);
      console.log(`[MultiRankAggregator] 未匹配样本:`, unmatchedSamples);
    }

    console.log(`[MultiRankAggregator] ${type} 榜单处理完成: ${mergedCount} 个已匹配(含${imageMatchedCount}个图片匹配), ${addedCount} 个新增${unmatchedCount > 0 ? `, ${unmatchedCount} 个未匹配` : ''}`);
  }

  /**
   * 解析价格范围
   * ✅ 支持：字符串或已解析的 PriceRange 对象
   */
  private static parsePriceRange(price: string | PriceRange | undefined): PriceRange | null {
    if (!price) return null;

    // 如果已经是 PriceRange 对象，直接返回
    if (typeof price === 'object') {
      return price;
    }

    // 如果是字符串，进行解析
    const priceStr = String(price);
    const parts = priceStr.split('-').map(s => parseFloat(s.trim()));
    const min = parts[0] || 0;
    const max = parts[1] || min;
    const median = (min + max) / 2;

    return {
      min,
      max,
      median,
      currency: 'VND',  // 默认越南盾
      cny: 0,  // TODO: 汇率转换
    };
  }

  /**
   * 计算渠道表现
   * ✅ 新增：支持GMV榜、飙升榜、商品机会榜
   */
  private static calculateChannelPerformance(product: AggregatedProduct): ChannelPerformance {
    const { totalRank } = product;

    // 假设榜单最多1000个产品
    const maxRank = 1000;

    // 计算各渠道评分（排名越低分数越高）
    const influencerScore = product.influencerRank
      ? Math.max(0, 100 - (product.influencerRank / maxRank * 100))
      : 0;

    const videoScore = product.videoRank
      ? Math.max(0, 100 - (product.videoRank / maxRank * 100))
      : 0;

    const liveScore = product.liveRank
      ? Math.max(0, 100 - (product.liveRank / maxRank * 100))
      : 0;

    const cardScore = product.cardRank
      ? Math.max(0, 100 - (product.cardRank / maxRank * 100))
      : 0;

    const newScore = product.newRank
      ? Math.max(0, 100 - (product.newRank / maxRank * 100))
      : 0;

    // ✅ 新增：GMV榜、飙升榜、商品机会榜评分
    const gmvScore = product.gmvRank
      ? Math.max(0, 100 - (product.gmvRank / maxRank * 100))
      : 0;

    const surgeScore = product.surgeRank
      ? Math.max(0, 100 - (product.surgeRank / maxRank * 100))
      : 0;

    const opportunityScore = product.opportunityRank
      ? Math.max(0, 100 - (product.opportunityRank / maxRank * 100))
      : 0;

    // 找出最强渠道
    const scores: { [key: string]: number } = {
      total: totalRank ? Math.max(0, 100 - (totalRank / maxRank * 100)) : 0,
      influencer: influencerScore,
      video: videoScore,
      live: liveScore,
      card: cardScore,
      new: newScore,
      gmv: gmvScore,          // ✅ 新增
      surge: surgeScore,      // ✅ 新增
      opportunity: opportunityScore, // ✅ 新增
    };

    let bestChannel: 'total' | 'influencer' | 'video' | 'live' | 'card' | 'new' | 'gmv' | 'surge' | 'opportunity' = 'total';
    let bestScore = scores.total;

    for (const [key, score] of Object.entries(scores)) {
      if (score > bestScore) {
        bestChannel = key as any;
        bestScore = score;
      }
    }

    return {
      influencerRank: product.influencerRank,
      videoRank: product.videoRank,
      liveRank: product.liveRank,
      cardRank: product.cardRank,
      newRank: product.newRank,
      gmvRank: product.gmvRank,          // ✅ 新增
      surgeRank: product.surgeRank,      // ✅ 新增
      opportunityRank: product.opportunityRank, // ✅ 新增
      influencerScore,
      videoScore,
      liveScore,
      cardScore,
      newScore,
      gmvScore,            // ✅ 新增
      surgeScore,          // ✅ 新增
      opportunityScore,    // ✅ 新增
      bestChannel,
      bestScore,
    };
  }

  /**
   * 检测商机类型（Plan C版本）
   */
  static detectOpportunityType(
    product: AggregatedProduct,
    scores: ProductScores
  ): OpportunityType {
    const { totalRank, channelPerformance } = product;

    // 优先级1: 直播爆品（直播榜排名靠前）
    if (product.liveRank && product.liveRank <= 100) {
      return 'live_driven';
    }

    // 优先级2: 黑马新品（新品榜排名靠前 + 总榜排名前500）
    const isNewProduct = product.newRank && product.newRank <= 100;
    const isTopTotal = totalRank && totalRank <= 500;
    const isNewBetter = product.newRank && totalRank && product.newRank <= totalRank;
    if (isNewProduct && isTopTotal && isNewBetter) {
      return 'dark_horse';
    }

    // 优先级3: 蓝海商品（总榜排名>500 + 特定渠道排名靠前）
    const isNotTop = totalRank && totalRank > 500;
    const hasChannelAdvantage =
      (product.influencerRank && product.influencerRank <= 100) ||
      (product.videoRank && product.videoRank <= 100) ||
      (product.liveRank && product.liveRank <= 100) ||
      (product.cardRank && product.cardRank <= 100);
    if (isNotTop && hasChannelAdvantage) {
      return 'blue_ocean';
    }

    // 默认: 红海商品（总榜排名靠前）
    return 'red_ocean';
  }

  /**
   * ✅ 新增：差异对比引擎（Dual-Cycle Comparison）
   * 计算本期与参考期的差异数据
   *
   * @param currentProducts 本期产品列表
   * @param referenceProducts 参考期产品列表
   * @returns 带有差异标记的产品映射（标题 → 差异数据）
   */
  static computeDiffData(
    currentProducts: AggregatedProduct[],
    referenceProducts: AggregatedProduct[]
  ): Map<string, import('./ScoringEngine').DiffData> {
    const diffMap = new Map<string, import('./ScoringEngine').DiffData>();

    // 构建参考期产品映射（标题 → 产品）
    const refMap = new Map<string, AggregatedProduct>();
    for (const product of referenceProducts) {
      const title = this.normalizeTitle(product.title);
      refMap.set(title, product);
    }

    // 遍历本期产品，计算差异
    for (const currentProduct of currentProducts) {
      const title = this.normalizeTitle(currentProduct.title);
      const refProduct = refMap.get(title);

      const diffData: import('./ScoringEngine').DiffData = {
        // 新品判定：本期有，参考期无
        isNewEntry: !refProduct,

        // 增长率计算
        growthRate: null,
        rankChange: null,

        // 素材更替
        newAssets: [],
        replacedAssets: false,

        // 参考期数据
        referenceRank: refProduct?.totalRank || null,
        referenceSales: refProduct?.totalSales || null,
      };

      // 如果两边都存在，计算增长率
      if (refProduct && currentProduct.totalSales && refProduct.totalSales) {
        // 假设本期是7天，参考期是28天，需要对齐
        // 参考期周销量 = 参考期销量 / 4
        const refWeeklySales = refProduct.totalSales / 4;
        if (refWeeklySales > 0) {
          diffData.growthRate = ((currentProduct.totalSales - refWeeklySales) / refWeeklySales) * 100;
        }

        // 排名变化
        if (currentProduct.totalRank && refProduct.totalRank) {
          diffData.rankChange = refProduct.totalRank - currentProduct.totalRank; // 正数=上升
        }
      }

      // 检查视频素材更替（对比视频榜）
      if (currentProduct.videoLinks && refProduct?.videoLinks) {
        const currentLinks = new Set(currentProduct.videoLinks);
        const refLinks = new Set(refProduct.videoLinks);

        // 新增的素材
        for (const link of currentLinks) {
          if (!refLinks.has(link)) {
            diffData.newAssets.push(link);
          }
        }

        diffData.replacedAssets = diffData.newAssets.length > 0;
      }

      // ✅ 新增：关键词榜单双周期对比
      if (refProduct) {
        // 搜索量变化
        if (currentProduct.keywordSearchVolume && refProduct.keywordSearchVolume) {
          diffData.keywordSearchVolumeChange = currentProduct.keywordSearchVolume - refProduct.keywordSearchVolume;
          diffData.referenceKeywordSearchVolume = refProduct.keywordSearchVolume;
        }
        // 竞争度变化
        if (currentProduct.keywordCompetition && refProduct.keywordCompetition) {
          diffData.keywordCompetitionChange = currentProduct.keywordCompetition - refProduct.keywordCompetition;
          diffData.referenceKeywordCompetition = refProduct.keywordCompetition;
        }
        // 机会分数变化
        if (currentProduct.keywordOpportunityScore && refProduct.keywordOpportunityScore) {
          diffData.keywordOpportunityScoreChange = currentProduct.keywordOpportunityScore - refProduct.keywordOpportunityScore;
        }
      }

      diffMap.set(title, diffData);
    }

    return diffMap;
  }

  /**
   * 生成行动建议
   */
  static generateActionItems(
    opportunityType: OpportunityType,
    product: AggregatedProduct,
    scores: ProductScores
  ): string[] {
    const actions: string[] = [];

    switch (opportunityType) {
      case 'live_driven':
        actions.push('BD达人合作，不要自己播');
        actions.push('提供优惠佣金');
        actions.push('准备直播素材包');
        break;

      case 'dark_horse':
        actions.push('快速跟进，推出类似产品');
        actions.push('优化价格，突出差异化');
        actions.push('加大内容营销投入');
        break;

      case 'blue_ocean':
        actions.push('深入研究市场需求');
        actions.push('打造独特卖点');
        actions.push('建立品牌认知');
        break;

      case 'red_ocean':
        actions.push('寻找细分市场');
        actions.push('优化产品组合');
        actions.push('提升服务质量');
        break;
    }

    // 添加渠道相关建议
    const { channelPerformance } = product;
    if (channelPerformance.bestChannel === 'video' && channelPerformance.videoScore > 80) {
      actions.push('加大视频投放（最强渠道）');
    } else if (channelPerformance.bestChannel === 'influencer' && channelPerformance.influencerScore > 80) {
      actions.push('联系达人合作（最强渠道）');
    } else if (channelPerformance.bestChannel === 'card' && channelPerformance.cardScore > 80) {
      actions.push('优化商品详情页（最强渠道）');
    }

    return actions;
  }
}

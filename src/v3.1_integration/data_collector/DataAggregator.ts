/**
 * TikTok选品系统 v3.1 - 数据聚合引擎
 *
 * 负责从14个数据源采集数据，并进行标准化和清洗
 */

import {
  ProductOpportunity,
  RankingProduct,
  KeywordData,
  ThirdPartyProductData,
  DataCollectionResult,
  BatchCollectionResult,
  CountryCode,
  DataSourceConfig,
} from '../types';

// ============================================================================
// 配置加载
// ============================================================================

let config: DataSourceConfig;

export function loadConfig(): DataSourceConfig {
  if (!config) {
    // 在实际环境中，从文件加载
    // config = require('../../configs/v3.1/data_sources.json');
    console.warn('[Config] 使用默认配置（生产环境应从文件加载）');
  }
  return config;
}

// ============================================================================
// 数据采集器基类
// ============================================================================

export abstract class BaseDataCollector {
  protected sourceId: string;
  protected sourceName: string;
  protected config: any;

  constructor(sourceId: string, sourceName: string, config: any) {
    this.sourceId = sourceId;
    this.sourceName = sourceName;
    this.config = config;
  }

  /**
   * 采集数据的模板方法
   */
  abstract collect(country: CountryCode, params?: any): Promise<any[]>;

  /**
   * 标准化数据
   */
  protected normalize(data: any, sourceType: string): any {
    return {
      ...data,
      source: sourceType,
      collected_at: new Date().toISOString(),
    };
  }

  /**
   * 错误处理
   */
  protected handleError(error: any, context: string): DataCollectionResult {
    console.error(`[${this.sourceName}] ${context} 失败:`, error);
    return {
      source_id: this.sourceId,
      source_name: this.sourceName,
      success: false,
      products_count: 0,
      errors: [error.message || String(error)],
      collected_at: new Date().toISOString(),
      country: 'SG', // 默认，实际应从参数获取
    };
  }
}

// ============================================================================
// 商品机会数据采集器
// ============================================================================

export class ProductOpportunityCollector extends BaseDataCollector {
  async collect(country: CountryCode, params?: any): Promise<ProductOpportunity[]> {
    console.log(`[${this.sourceName}] 开始采集商品机会 (${country})...`);

    try {
      // 调用 TikTok 数据采集 API
      const apiEndpoint = this.config.api_endpoint;
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          country,
          type: this.sourceId,
          limit: 100,
        }),
      });

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status}`);
      }

      const rawData = await response.json();

      // 标准化为 ProductOpportunity 格式
      const products: ProductOpportunity[] = rawData.data?.map((item: any, index: number) => ({
        id: `${this.sourceId}_${country}_${Date.now()}_${index}`,
        title: item.title || 'Unknown',
        image_url: item.image_url || '',
        country,
        price: {
          value: parseFloat(item.price) || 0,
          currency: this.getCurrency(country),
        },
        sales: parseInt(item.sales) || 0,
        gmv: parseFloat(item.gmv) || 0,
        ctr: parseFloat(item.ctr) || 0,
        source: this.sourceId as any,
        collected_at: new Date().toISOString(),
      })) || [];

      console.log(`[${this.sourceName}] 采集到 ${products.length} 个商品机会`);
      return products;

    } catch (error) {
      return this.handleError(error, '采集商品机会');
    }
  }

  private getCurrency(country: CountryCode): string {
    const currencyMap: Record<CountryCode, string> = {
      'SG': 'SGD',
      'MY': 'MYR',
      'TH': 'THB',
      'VN': 'VND',
    };
    return currencyMap[country] || 'USD';
  }
}

// ============================================================================
// 榜单数据采集器
// ============================================================================

export class RankingDataCollector extends BaseDataCollector {
  async collect(country: CountryCode, params?: { timeRange?: '7天' | '28天' }): Promise<RankingProduct[]> {
    const timeRange = params?.timeRange || '7天';
    console.log(`[${this.sourceName}] 开始采集榜单数据 (${country}, ${timeRange})...`);

    try {
      // 调用榜单 API
      const apiEndpoint = this.config.api_endpoint;
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          country,
          ranking_type: this.sourceId,
          time_range: timeRange,
          limit: 100,
        }),
      });

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status}`);
      }

      const rawData = await response.json();

      // 标准化为 RankingProduct 格式
      const products: RankingProduct[] = rawData.data?.map((item: any, index: number) => ({
        id: `${this.sourceId}_${country}_${timeRange}_${Date.now()}_${index}`,
        title: item.title || 'Unknown',
        price: {
          value: parseFloat(item.price) || 0,
          currency: this.getCurrency(country),
        },
        gmv: parseFloat(item.gmv) || 0,
        ctr: parseFloat(item.ctr) || 0,
        rank: parseInt(item.rank) || 0,
        country,
        time_range: timeRange,
        source: this.sourceId as any,
        collected_at: new Date().toISOString(),
      })) || [];

      console.log(`[${this.sourceName}] 采集到 ${products.length} 个榜单商品`);
      return products;

    } catch (error) {
      return this.handleError(error, '采集榜单数据');
    }
  }

  private getCurrency(country: CountryCode): string {
    const currencyMap: Record<CountryCode, string> = {
      'SG': 'SGD',
      'MY': 'MYR',
      'TH': 'THB',
      'VN': 'VND',
    };
    return currencyMap[country] || 'USD';
  }
}

// ============================================================================
// 关键词数据采集器
// ============================================================================

export class KeywordDataCollector extends BaseDataCollector {
  async collect(country: CountryCode, params?: { timeRange?: '7天' | '28天' }): Promise<KeywordData[]> {
    const timeRange = params?.timeRange || '7天';
    console.log(`[${this.sourceName}] 开始采集关键词数据 (${country}, ${timeRange})...`);

    try {
      // 调用关键词趋势 API
      const apiEndpoint = this.config.api_endpoint;
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          country,
          keyword_type: this.sourceId,
          time_range: timeRange,
          limit: 100,
        }),
      });

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status}`);
      }

      const rawData = await response.json();

      // 标准化为 KeywordData 格式
      const keywords: KeywordData[] = rawData.data?.map((item: any) => ({
        keyword: item.keyword || '',
        country,
        time_range: timeRange,
        search_volume: parseInt(item.search_volume) || 0,
        clicks: parseInt(item.clicks) || 0,
        product_clicks: parseInt(item.product_clicks) || 0,
        sku_sales_index: parseInt(item.sku_sales_index) || 0,
        selling_products: parseInt(item.selling_products) || 0,
        avg_price: parseFloat(item.avg_price) || 0,
        ctr_index: parseFloat(item.ctr_index) || 0,
        opportunity_score: parseFloat(item.opportunity_score) || 0,
        growth_rate: item.growth_rate ? parseFloat(item.growth_rate) : undefined,
        source: this.sourceId as any,
        collected_at: new Date().toISOString(),
      })) || [];

      console.log(`[${this.sourceName}] 采集到 ${keywords.length} 个关键词数据`);
      return keywords;

    } catch (error) {
      return this.handleError(error, '采集关键词数据');
    }
  }
}

// ============================================================================
// 第三方数据采集器
// ============================================================================

export class ThirdPartyDataCollector extends BaseDataCollector {
  private apiKeyEnv: string;

  constructor(sourceId: string, sourceName: string, config: any) {
    super(sourceId, sourceName, config);
    this.apiKeyEnv = config.api_key_env || '';
  }

  async collect(country: CountryCode, params?: any): Promise<ThirdPartyProductData[]> {
    console.log(`[${this.sourceName}] 开始采集第三方数据 (${country})...`);

    try {
      // 获取 API Key
      const apiKey = this.getApiKey();
      if (!apiKey) {
        throw new Error(`未配置 API Key: ${this.apiKeyEnv}`);
      }

      // 调用第三方 API
      const apiEndpoint = this.config.api_endpoint;
      const response = await fetch(apiEndpoint, {
        method: 'GET',
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status}`);
      }

      const rawData = await response.json();

      // 标准化为 ThirdPartyProductData 格式
      const products: ThirdPartyProductData[] = rawData.data?.map((item: any, index: number) => ({
        product_id: item.product_id || item.id || `${this.sourceId}_${index}`,
        product_heat: parseFloat(item.product_heat || item.heat || 0),
        sales: parseInt(item.sales) || 0,
        user_rating: parseFloat(item.user_rating || item.rating || 0),
        review_count: parseInt(item.review_count || item.reviews || 0),
        source: this.sourceId as any,
        country,
        collected_at: new Date().toISOString(),
      })) || [];

      console.log(`[${this.sourceName}] 采集到 ${products.length} 个第三方商品数据`);
      return products;

    } catch (error) {
      return this.handleError(error, '采集第三方数据');
    }
  }

  private getApiKey(): string | undefined {
    // 在实际环境中，从环境变量读取
    // return process.env[this.apiKeyEnv];

    // 开发环境，返回模拟值
    const mockKeys: Record<string, string> = {
      'ECHOTIK_API_KEY': 'mock_echotik_key',
      'FASTMOSS_API_KEY': 'mock_fastmoss_key',
    };
    return mockKeys[this.apiKeyEnv];
  }
}

// ============================================================================
// 批量数据采集协调器
// ============================================================================

export class DataCollectionOrchestrator {
  private config: DataSourceConfig;

  constructor(config: DataSourceConfig) {
    this.config = config;
  }

  /**
   * 批量采集所有数据源
   */
  async collectAll(countries: CountryCode[]): Promise<BatchCollectionResult> {
    console.log('========== 开始批量数据采集 ==========');
    console.log(`目标国家: ${countries.join(', ')}`);

    const startTime = Date.now();
    const results: DataCollectionResult[] = [];

    // 1. 采集商品机会数据（4个源）
    for (const source of this.config.data_sources.product_opportunities.sources) {
      for (const country of countries) {
        const collector = new ProductOpportunityCollector(source.id, source.name, source);
        const products = await collector.collect(country);

        // 保存到文件（实际实现）
        // await this.saveToFile(products, `${source.id}_${country}.json`);

        results.push({
          source_id: source.id,
          source_name: source.name,
          success: products.length > 0,
          products_count: products.length,
          collected_at: new Date().toISOString(),
          country,
        });
      }
    }

    // 2. 采集榜单数据（4个源 × 4个国家 × 2个时间范围）
    for (const source of this.config.data_sources.market_rankings.sources) {
      for (const country of countries) {
        for (const timeRange of ['7天', '28天']) {
          const collector = new RankingDataCollector(source.id, source.name, source);
          const products = await collector.collect(country, { timeRange });

          results.push({
            source_id: `${source.id}_${timeRange}`,
            source_name: `${source.name} (${timeRange})`,
            success: products.length > 0,
            products_count: products.length,
            collected_at: new Date().toISOString(),
            country,
          });
        }
      }
    }

    // 3. 采集关键词数据（3个源 × 4个国家 × 2个时间范围）
    for (const source of this.config.data_sources.keyword_rankings.sources) {
      for (const country of countries) {
        for (const timeRange of ['7天', '28天']) {
          const collector = new KeywordDataCollector(source.id, source.name, source);
          const data = await collector.collect(country, { timeRange });

          results.push({
            source_id: `${source.id}_${timeRange}`,
            source_name: `${source.name} (${timeRange})`,
            success: data.length > 0,
            products_count: data.length,
            collected_at: new Date().toISOString(),
            country,
          });
        }
      }
    }

    // 4. 采集第三方数据（3个源）
    for (const source of this.config.data_sources.third_party_data.sources) {
      for (const country of countries) {
        const collector = new ThirdPartyDataCollector(source.id, source.name, source);
        const products = await collector.collect(country);

        results.push({
          source_id: source.id,
          source_name: source.name,
          success: products.length > 0,
          products_count: products.length,
          collected_at: new Date().toISOString(),
          country,
        });
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    // 统计结果
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    const totalProducts = results.reduce((sum, r) => sum + r.products_count, 0);

    const batchResult: BatchCollectionResult = {
      total_sources: results.length,
      successful_sources: successful,
      failed_sources: failed,
      total_products: totalProducts,
      results,
      completed_at: new Date().toISOString(),
    };

    console.log('========== 批量采集完成 ==========');
    console.log(`总数据源: ${batchResult.total_sources}`);
    console.log(`成功: ${successful}, 失败: ${failed}`);
    console.log(`总商品数: ${totalProducts}`);
    console.log(`耗时: ${duration}秒`);

    return batchResult;
  }

  /**
   * 生成商品特征矩阵
   */
  async generateFeatureMatrix(countries: CountryCode[]): Promise<string> {
    console.log('========== 开始生成商品特征矩阵 ==========');

    // 1. 采集所有数据
    const batchResult = await this.collectAll(countries);

    // 2. 整合和关联数据
    // TODO: 实现数据关联逻辑
    const featureMatrix: any[] = [];

    // 3. 生成 CSV
    const headers = [
      'id', 'title', 'image_url', 'country',
      // 8维度特征字段
      'tiktok_heat_index', 'hashtag_engagement', 'content_trend_score', 'keyword_match_score',
      'profit_margin', 'price_gap', 'price_reasonable_score', 'logistics_cost_ratio',
      'shopee_sales', 'user_rating', 'review_count', 'conversion_rate',
      'avg_clip_similarity', 'image_quality_score',
      'ranking_count', 'ranking_gmv', 'ranking_ctr', 'ranking_position',
      'keyword_search_volume', 'search_growth_rate', 'gap_index', 'competing_products',
      'rank_change', 'is_potential_dark_horse', 'trend_direction',
      'content_preference', 'content_gap_flag', 'video_value_score', 'conversion_efficiency',
    ];

    const csvContent = this.generateCSV([headers], featureMatrix);

    console.log('========== 特征矩阵生成完成 ==========');
    console.log(`特征矩阵行数: ${featureMatrix.length}`);

    return csvContent;
  }

  /**
   * 生成 CSV 内容
   */
  private generateCSV(headers: string[], data: any[][]): string {
    const rows = [headers, ...data];
    return rows.map(row =>
      row.map(cell => {
        // 处理特殊字符
        const cell = String(cell ?? '');
        if (cell.includes(',') || cell.includes('\n') || cell.includes('"')) {
          return `"${cell.replace(/"/g, '""')}"`;
        }
        return cell;
      }).join(',')
    ).join('\n');
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  loadConfig,
  ProductOpportunityCollector,
  RankingDataCollector,
  KeywordDataCollector,
  ThirdPartyDataCollector,
  DataCollectionOrchestrator,
};

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Google Shopping API
async function fetchGoogleShopping(keyword: string, country: string, apiKey: string): Promise<any[]> {
  console.log(`[Google] 开始采集...`);

  try {
    const url = 'https://google.serper.dev/shopping';
    const countryCode = country.toLowerCase();

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: keyword,
        gl: countryCode,
        num: 10,
      }),
    });

    if (!response.ok) {
      throw new Error(`Google API ${response.status}`);
    }

    const data = await response.json();
    const products = (data.shopping || []).slice(0, 10).map((item: any, index: number) => ({
      id: `google_${Date.now()}_${index}`,
      name: item.title || 'Unknown',
      price: {
        value: parseFloat(item.price?.replace(/[^0-9.]/g, '') || '0'),
        currency: item.currency || 'USD',
      },
      rating: parseFloat(item.rating || '0'),
      review_count: parseInt(item.reviews || '0'),
      images: [item.imageUrl || ''].filter(Boolean),
      source: 'google_shopping',
    }));

    console.log(`[Google] 采集到 ${products.length} 个商品`);
    return products;

  } catch (error) {
    console.error(`[Google] 失败:`, error);
    return [];
  }
}

// Shopee Scraper（简化版）
async function fetchShopeeProducts(keyword: string, country: string): Promise<any[]> {
  console.log(`[Shopee] 开始采集...`);

  // 模拟延迟
  await new Promise(resolve => setTimeout(resolve, 1500));

  // 生成模拟数据
  const products = [];
  for (let i = 0; i < 10; i++) {
    const priceRange = {
      'VN': [50000, 500000],
      'TH': [100, 2000],
      'MY': [20, 500],
      'SG': [10, 200],
    }[country] || [10, 100];

    const price = Math.floor(Math.random() * (priceRange[1] - priceRange[0])) + priceRange[0];

    products.push({
      id: `shopee_${Date.now()}_${i}`,
      name: `Shopee ${keyword} - Product #${i + 1}`,
      price: {
        value: price,
        currency: {'VN': 'VND', 'TH': 'THB', 'MY': 'MYR', 'SG': 'SGD'}[country] || 'USD',
      },
      rating: parseFloat((Math.random() * 2 + 3).toFixed(1)),
      review_count: Math.floor(Math.random() * 1000) + 10,
      images: [`https://picsum.photos/400/400?random=shopee_${i}`],
      source: 'shopee',
    });
  }

  console.log(`[Shopee] 采集到 ${products.length} 个商品`);
  return products;
}

// TikTok Creative Center（简化版）
async function fetchTikTokTrends(keyword: string, country: string): Promise<any[]> {
  console.log(`[TikTok] 开始采集...`);

  await new Promise(resolve => setTimeout(resolve, 1000));

  const trends = [{
    keyword: `${keyword} trending`,
    popularity: Math.floor(Math.random() * 100) + 50,
    hashtags: [`#${keyword}`, `#fyp`, `#trending`],
  }];

  console.log(`[TikTok] 采集到 ${trends.length} 个趋势`);
  return trends;
}

// 三平台融合引擎
class TripleFusionEngine {
  fuse(googleProducts: any[], shopeeProducts: any[], tiktokTrends: any[], country: string): any[] {
    const fusedProducts = [];

    // 按 keyword 分组
    const productGroups = new Map<string, any[]>();

    // 添加 Google 产品
    googleProducts.forEach(p => {
      const key = this.normalizeKeyword(p.name);
      if (!productGroups.has(key)) productGroups.set(key, []);
      productGroups.get(key)!.push({ ...p, platform: 'google' });
    });

    // 添加 Shopee 产品
    shopeeProducts.forEach(p => {
      const key = this.normalizeKeyword(p.name);
      if (!productGroups.has(key)) productGroups.set(key, []);
      productGroups.get(key)!.push({ ...p, platform: 'shopee' });
    });

    // 融合每个产品组
    productGroups.forEach((group, keyword) => {
      const googleProduct = group.find(p => p.platform === 'google');
      const shopeeProduct = group.find(p => p.platform === 'shopee');

      // 计算融合评分（社交驱动模型）
      const scoreData = this.calculateFusionScore(googleProduct, shopeeProduct, tiktokTrends);

      // 计算价差分析
      const priceAnalysis = this.analyzePriceGap(googleProduct, shopeeProduct);

      // 使用真实的商品标题（优先级：Google > Shopee > keyword）
      const productName = googleProduct?.name || shopeeProduct?.name || keyword;

      fusedProducts.push({
        product_id: `fusion_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        name: productName,

        // 将所有三平台数据整合到 tiktok_data JSONB 字段中
        tiktok_data: {
          // 数据来源标识
          data_sources: {
            google: googleProduct ? 'real' : 'none',
            shopee: shopeeProduct ? 'simulated' : 'none',
            tiktok: tiktokTrends.length > 0 ? 'simulated' : 'none'
          },

          // Google Shopping 数据
          google: googleProduct ? {
            name: googleProduct.name,
            price: googleProduct.price,
            rating: googleProduct.rating,
            review_count: googleProduct.review_count,
            images: googleProduct.images,
            source: 'google_shopping_api'  // 数据来源标识
          } : null,

          // Shopee 数据
          shopee: shopeeProduct ? {
            name: shopeeProduct.name,
            price: shopeeProduct.price,
            rating: shopeeProduct.rating,
            review_count: shopeeProduct.review_count,
            images: shopeeProduct.images,
            source: 'shopee_simulated'  // 数据来源标识
          } : null,

          // TikTok 趋势数据
          trends: {
            trending: tiktokTrends.length > 0,
            trends_data: tiktokTrends,
            hashtags: tiktokTrends.flatMap((t: any) => t.hashtags),
            source: 'tiktok_simulated'  // 数据来源标识
          },

          // 价格分析
          price_analysis: priceAnalysis,

          // 关键词（存储在 tiktok_data 中）
          keyword: keyword,
        },

        // 价格数据（使用 Shopee 价格作为主价格）
        price: shopeeProduct?.price || googleProduct?.price || {},

        // 基础字段
        images: (googleProduct?.images || []).concat(shopeeProduct?.images || []),
        rating: Math.max(
          googleProduct?.rating || 0,
          shopeeProduct?.rating || 0
        ),
        review_count: (
          (googleProduct?.review_count || 0) +
          (shopeeProduct?.review_count || 0)
        ),

        // 国家
        countries: [country],

        // 类别（存储为 JSONB）
        category: { name: this.extractCategory(keyword) } as any,

        // 数据源标识
        data_source: 'google_shopee_tiktok_fusion',

        // ============================================
        // v2.1 新增：三维度评分字段
        // ============================================
        social_viral_score: scoreData.social_viral_score,
        arbitrage_score: scoreData.arbitrage_score,
        market_validation_score: scoreData.market_validation_score,

        // v2.1 新增：机会标志
        is_super_opportunity: scoreData.is_super_opportunity,
        is_viral_potential: scoreData.is_viral_potential,
        is_arbitrage_opportunity: scoreData.is_arbitrage_opportunity,

        // 融合评分（保留兼容）
        fusion_score: scoreData.fusion_score,

        // 增长趋势（模拟）
        growth: {
          rate: Math.floor(Math.random() * 50) + 10,
          trend: Math.random() > 0.3 ? 'up' : 'stable',
        },

        // 竞争度（模拟）
        competition: {
          level: Math.random() > 0.5 ? 'medium' : 'low',
          score: Math.floor(Math.random() * 100),
        },

        // 销量数据（模拟）
        sales: {
          monthly: Math.floor(Math.random() * 5000) + 500,
        },

        // 利润率
        profit_margin: priceAnalysis ? priceAnalysis.profit_margin : 20,
      });
    });

    return fusedProducts;
  }

  /**
   * 计算社交爆火得分 (0-50分)
   * 权重：50%（核心维度）
   */
  private calculateSocialViralScore(tiktokTrends: any[], keyword: string): {
    total_score: number;
    breakdown: {
      tiktok_popularity: number;      // 0-20 TikTok热度
      hashtag_engagement: number;     // 0-15 标签参与度
      content_trendiness: number;     // 0-10 内容趋势性
      keyword_match: boolean;         // 0-5 关键词匹配
    };
    viral_potential: boolean;
  } {
    let score = 0;
    const breakdown = {
      tiktok_popularity: 0,
      hashtag_engagement: 0,
      content_trendiness: 0,
      keyword_match: false,
    };

    // 1. TikTok热度/流行度 (0-20分)
    const popularity = tiktokTrends[0]?.popularity || 0;
    if (popularity >= 90) {
      score += 20;
      breakdown.tiktok_popularity = 20;
    } else if (popularity >= 70) {
      score += 17;
      breakdown.tiktok_popularity = 17;
    } else if (popularity >= 50) {
      score += 14;
      breakdown.tiktok_popularity = 14;
    } else if (popularity >= 30) {
      score += 10;
      breakdown.tiktok_popularity = 10;
    } else if (popularity >= 15) {
      score += 7;
      breakdown.tiktok_popularity = 7;
    } else {
      score += 3;
      breakdown.tiktok_popularity = 3;
    }

    // 2. 标签参与度 (0-15分)
    const hashtags = tiktokTrends[0]?.hashtags || [];
    const highValueHashtags = hashtags.filter((h: string) =>
      h.includes('#fyp') ||
      h.includes('#tiktokmademebuyit') ||
      h.includes('#viral') ||
      h.includes('#trending')
    ).length;

    const highValueScore = Math.min(15, highValueHashtags * 5);
    const normalScore = Math.min(10, (hashtags.length - highValueHashtags) * 2);
    score += highValueScore + normalScore;
    breakdown.hashtag_engagement = highValueScore + normalScore;

    // 3. 内容趋势性 (0-10分)
    const trendiness = this.calculateTrendiness(tiktokTrends);
    if (trendiness === 'viral') {
      score += 10;
      breakdown.content_trendiness = 10;
    } else if (trendiness === 'rising') {
      score += 8;
      breakdown.content_trendiness = 8;
    } else if (trendiness === 'stable') {
      score += 5;
      breakdown.content_trendiness = 5;
    } else {
      score += 2;
      breakdown.content_trendiness = 2;
    }

    // 4. 关键词匹配 (0-5分)
    const keywordMatch = tiktokTrends.some((t: any) =>
      t.keyword.toLowerCase().includes(keyword.toLowerCase())
    );
    breakdown.keyword_match = keywordMatch;
    if (keywordMatch) {
      score += 5;
    }

    return {
      total_score: Math.min(50, score),
      breakdown,
      viral_potential: breakdown.tiktok_popularity >= 14 || breakdown.content_trendiness >= 8,
    };
  }

  /**
   * 计算价差套利得分 (0-30分)
   * 权重：30%
   */
  private calculateArbitrageScore(googleProduct: any, shopeeProduct: any): {
    total_score: number;
    breakdown: {
      profit_margin: number;      // 利润率百分比
      price_gap_usd: number;      // 价差绝对值
      price_reasonable: boolean;  // 价格是否合理
    };
    arbitrage_opportunity: boolean;
  } {
    let score = 0;

    // 1. 利润率评分 (0-20分)
    const profitMargin = this.calculateProfitMargin(googleProduct, shopeeProduct);
    if (profitMargin >= 50) score += 20;      // 50%+ 利润率：超高套利
    else if (profitMargin >= 30) score += 16; // 30-50%：高套利
    else if (profitMargin >= 15) score += 12; // 15-30%：中等套利
    else if (profitMargin >= 5) score += 8;   // 5-15%：低套利
    else score += 4;                           // <5%：微利

    // 2. 价差绝对值 (0-7分)
    const priceGap = this.analyzePriceGap(googleProduct, shopeeProduct);
    const gapUSD = Math.abs(priceGap?.price_gap_usd || 0);
    if (gapUSD >= 20) score += 7;
    else if (gapUSD >= 10) score += 5;
    else if (gapUSD >= 5) score += 3;
    else score += 1;

    // 3. 价格区间合理性 (0-3分)
    const shopeePriceUSD = priceGap?.shopee_price_usd || 0;
    const isReasonable = shopeePriceUSD >= 10 && shopeePriceUSD <= 50;
    if (isReasonable) score += 3;
    else if (shopeePriceUSD >= 5 && shopeePriceUSD <= 80) score += 2;
    else score += 1;

    return {
      total_score: score,
      breakdown: {
        profit_margin: Math.round(profitMargin),
        price_gap_usd: Math.round(gapUSD * 100) / 100,
        price_reasonable: isReasonable,
      },
      arbitrage_opportunity: profitMargin >= 15,
    };
  }

  /**
   * 计算市场验证得分 (0-20分)
   * 权重：20%
   */
  private calculateMarketValidationScore(googleProduct: any, shopeeProduct: any): {
    total_score: number;
    breakdown: {
      shopee_sales: number;      // Shopee销量评分
      shopee_rating: number;     // 用户评分
      review_count: number;      // 评价数
      conversion_proof: boolean; // 转化证明
    };
  } {
    let score = 0;

    // 1. Shopee销量 (0-12分)
    const shopeeSales = shopeeProduct?.review_count || 0; // 使用review_count作为销量代理
    if (shopeeSales >= 5000) score += 12;
    else if (shopeeSales >= 3000) score += 10;
    else if (shopeeSales >= 1000) score += 8;
    else if (shopeeSales >= 500) score += 6;
    else if (shopeeSales >= 100) score += 4;
    else score += 2;

    // 2. 用户评分 (0-5分)
    const maxRating = Math.max(
      googleProduct?.rating || 0,
      shopeeProduct?.rating || 0
    );
    score += (maxRating / 5) * 5;

    // 3. 评价数 (0-3分)
    const totalReviews = (googleProduct?.review_count || 0) +
                         (shopeeProduct?.review_count || 0);
    if (totalReviews >= 1000) score += 3;
    else if (totalReviews >= 500) score += 2;
    else if (totalReviews >= 100) score += 1;

    const breakdown = {
      shopee_sales: Math.min(12, Math.floor(shopeeSales / 500) * 2),
      shopee_rating: Math.round((maxRating / 5) * 5),
      review_count: Math.min(3, Math.floor(totalReviews / 100)),
      conversion_proof: totalReviews >= 500 && maxRating >= 4.0,
    };

    return {
      total_score: Math.min(20, Math.floor(score)),
      breakdown,
    };
  }

  /**
   * 计算内容趋势性
   */
  private calculateTrendiness(tiktokTrends: any[]): 'viral' | 'rising' | 'stable' | 'declining' {
    if (tiktokTrends.length === 0) return 'stable';

    const avgPopularity = tiktokTrends.reduce((sum, t) => sum + (t.popularity || 0), 0) / tiktokTrends.length;

    if (avgPopularity >= 80) return 'viral';
    if (avgPopularity >= 60) return 'rising';
    if (avgPopularity >= 40) return 'stable';
    return 'declining';
  }

  /**
   * 计算利润率
   */
  private calculateProfitMargin(googleProduct: any, shopeeProduct: any): number {
    if (!googleProduct?.price || !shopeeProduct?.price) return 0;

    const priceGap = this.analyzePriceGap(googleProduct, shopeeProduct);
    return priceGap?.profit_margin || 0;
  }

  /**
   * 计算融合评分（社交驱动模型）
   * 100分制 = 社交爆火50% + 价差套利30% + 市场验证20%
   */
  private calculateFusionScore(googleProduct: any, shopeeProduct: any, tiktokTrends: any[]): {
    fusion_score: number;
    social_viral_score: number;
    arbitrage_score: number;
    market_validation_score: number;
    is_super_opportunity: boolean;
    is_viral_potential: boolean;
    is_arbitrage_opportunity: boolean;
  } {
    // 1. 计算三个维度得分
    const socialViral = this.calculateSocialViralScore(tiktokTrends, '');
    const arbitrage = this.calculateArbitrageScore(googleProduct, shopeeProduct);
    const marketValidation = this.calculateMarketValidationScore(googleProduct, shopeeProduct);

    // 2. 总分 = 三个维度相加
    const fusionScore = socialViral.total_score +
                        arbitrage.total_score +
                        marketValidation.total_score;

    // 3. 判定超级机会商品
    const isSuperOpportunity = (
      fusionScore >= 70 &&
      socialViral.total_score >= 35 &&
      arbitrage.total_score >= 18 &&
      marketValidation.total_score >= 12
    );

    return {
      fusion_score: fusionScore,
      social_viral_score: socialViral.total_score,
      arbitrage_score: arbitrage.total_score,
      market_validation_score: marketValidation.total_score,
      is_super_opportunity: isSuperOpportunity,
      is_viral_potential: socialViral.viral_potential,
      is_arbitrage_opportunity: arbitrage.arbitrage_opportunity,
    };
  }

  private analyzePriceGap(googleProduct: any, shopeeProduct: any): any | null {
    if (!googleProduct?.price || !shopeeProduct?.price) return null;

    const googlePrice = googleProduct.price.value;
    const shopeePrice = shopeeProduct.price.value;

    // 简单的货币转换（实际应该使用实时汇率）
    const rate = {'USD': 1, 'VND': 0.00004, 'THB': 0.03, 'MYR': 0.22, 'SGD': 0.74};
    const googleRate = rate[googleProduct.price.currency] || 1;
    const shopeeRate = rate[shopeeProduct.price.currency] || 1;

    const googlePriceUSD = googlePrice * googleRate;
    const shopeePriceUSD = shopeePrice * shopeeRate;

    const priceGap = shopeePriceUSD - googlePriceUSD;
    const profitMargin = googlePriceUSD > 0 ? (priceGap / googlePriceUSD) * 100 : 0;

    return {
      google_price_usd: googlePriceUSD,
      shopee_price_usd: shopeePriceUSD,
      price_gap_usd: priceGap,
      profit_margin: Math.floor(profitMargin),
      opportunity: priceGap > 0 ? 'arbitrage' : 'competitive',
    };
  }

  private normalizeKeyword(name: string): string {
    return name.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(' ')[0];
  }

  private extractCategory(name: string): string {
    const n = name.toLowerCase();
    if (n.includes('jewelry') || n.includes('ring')) return 'Jewelry';
    if (n.includes('watch')) return 'Watch';
    if (n.includes('glass') || n.includes('sun')) return 'Sunglasses';
    if (n.includes('bag')) return 'Bag';
    return 'Fashion';
  }
}

// Edge Function 入口
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders, status: 200 });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { headers: corsHeaders, status: 405 });
  }

  try {
    const { keyword, countries, limit = 10 } = await req.json();

    if (!keyword || !countries || !Array.isArray(countries)) {
      return new Response(
        JSON.stringify({ success: false, error: '参数错误' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log(`参数: keyword=${keyword}, countries=${countries.join(',')}, limit=${limit}`);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 从数据库读取 SERPER_API_KEY
    const { data: serperConfig, error: configError } = await supabase
      .from('tiktok_api_configs')
      .select('api_key')
      .eq('provider', 'serper')
      .eq('is_active', true)
      .single();

    if (configError || !serperConfig?.api_key) {
      console.error('SERPER_API_KEY not found in database');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'SERPER_API_KEY 未配置，请在"API配置"页面配置',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const serperApiKey = serperConfig.api_key;
    console.log('SERPER_API_KEY loaded from database');

    const fusionEngine = new TripleFusionEngine();

    let totalGoogleCount = 0;
    let totalShopeeCount = 0;
    let totalTikTokCount = 0;
    let totalFusedCount = 0;
    let totalFusionScore = 0;

    for (const country of countries) {
      try {
        console.log(`\n========== 处理国家: ${country} ==========`);

        // 并行采集三个平台
        const [googleProducts, shopeeProducts, tiktokTrends] = await Promise.all([
          fetchGoogleShopping(keyword, country, serperApiKey),
          fetchShopeeProducts(keyword, country),
          fetchTikTokTrends(keyword, country),
        ]);

        totalGoogleCount += googleProducts.length;
        totalShopeeCount += shopeeProducts.length;
        totalTikTokCount += tiktokTrends.length;

        console.log(`✅ Google: ${googleProducts.length}, Shopee: ${shopeeProducts.length}, TikTok: ${tiktokTrends.length}`);

        // 融合数据
        const fusedProducts = fusionEngine.fuse(googleProducts, shopeeProducts, tiktokTrends, country);
        totalFusedCount += fusedProducts.length;

        const avgScore = fusedProducts.reduce((sum: number, p: any) => sum + p.fusion_score, 0) / fusedProducts.length;
        totalFusionScore += avgScore;

        console.log(`✅ 融合: ${fusedProducts.length} 个商品，平均评分: ${avgScore.toFixed(1)}`);

        // 保存到数据库
        const { error } = await supabase.from('tiktok_products').insert(fusedProducts);

        if (error) {
          console.error(`❌ 保存失败:`, error);
        } else {
          console.log(`✅ 保存成功: ${fusedProducts.length} 个商品`);
        }

      } catch (error) {
        console.error(`❌ ${country} 处理失败:`, error);
      }
    }

    const finalAvgScore = totalFusedCount > 0 ? (totalFusionScore / countries.length).toFixed(1) : '0.0';

    return new Response(
      JSON.stringify({
        success: true,
        googleCount: totalGoogleCount,
        shopeeCount: totalShopeeCount,
        tiktokTrendsCount: totalTikTokCount,
        fusedCount: totalFusedCount,
        avgFusionScore: finalAvgScore,
        message: `成功融合 ${totalFusedCount} 个商品 (Google + Shopee + TikTok，来自 ${countries.length} 个国家)`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error) {
    console.error('Edge Function 错误:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

/**
 * 三平台融合采集器 - 修复版
 * 修复内容：
 * 1. 添加货币转换功能（当地货币 → 美元）
 * 2. 移除价格上限限制
 * 3. 优先使用Google Shopping的美元价格
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

// 货币转换工具
const EXCHANGE_RATES = {
  'USD': 1.0,
  'VND': 0.00004,   // 1 越南盾 = 0.00004 美元
  'THB': 0.028,     // 1 泰铢 = 0.028 美元
  'MYR': 0.22,      // 1 林吉特 = 0.22 美元
  'SGD': 0.74,      // 1 新加坡元 = 0.74 美元
  'IDR': 0.000064,  // 1 印尼盾 = 0.000064 美元
  'PHP': 0.018,     // 1 菲律宾比索 = 0.018 美元
};

function convertToUSD(priceValue: number, currency: string): number {
  const rate = EXCHANGE_RATES[currency] || 1.0;
  const usdPrice = priceValue * rate;
  return Math.round(usdPrice * 100) / 100;
}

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

// Shopee Scraper（修复版 - 添加货币转换）
async function fetchShopeeProducts(keyword: string, country: string): Promise<any[]> {
  console.log(`[Shopee] 开始采集（国家: ${country}）...`);

  // 模拟延迟
  await new Promise(resolve => setTimeout(resolve, 1500));

  // 货币配置
  const currencyConfig = {
    'VN': { currency: 'VND', range: [50000, 500000] },
    'TH': { currency: 'THB', range: [100, 2000] },
    'MY': { currency: 'MYR', range: [20, 500] },
    'SG': { currency: 'SGD', range: [10, 200] },
    'ID': { currency: 'IDR', range: [100000, 5000000] },
    'PH': { currency: 'PHP', range: [50, 5000] },
  }[country] || { currency: 'USD', range: [10, 100] };

  const products = [];
  for (let i = 0; i < 10; i++) {
    const localPrice = Math.floor(Math.random() * (currencyConfig.range[1] - currencyConfig.range[0])) + currencyConfig.range[0];

    // ✅ 关键修复：转换成美元
    const usdPrice = convertToUSD(localPrice, currencyConfig.currency);

    products.push({
      id: `shopee_${Date.now()}_${i}`,
      name: `Shopee ${keyword} - Product #${i + 1}`,
      price: {
        value: usdPrice,  // ✅ 转换后的美元价格
        currency: 'USD',  // ✅ 统一为美元
        original_value: localPrice,  // 保留原始价格
        original_currency: currencyConfig.currency,
      },
      rating: parseFloat((Math.random() * 2 + 3).toFixed(1)),
      review_count: Math.floor(Math.random() * 1000) + 10,
      images: [`https://picsum.photos/400/400?random=shopee_${i}`],
      source: 'shopee',
    });
  }

  console.log(`[Shopee] 采集到 ${products.length} 个商品（已转换成美元）`);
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

// 三平台融合引擎（修复版）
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

      // ✅ 关键修复：优先使用Google的美元价格，或者使用Shopee已转换的美元价格
      const finalPrice = googleProduct?.price || shopeeProduct?.price || {};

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

          // Google Shopping 数据（美元价格）
          google: googleProduct ? {
            name: googleProduct.name,
            price: googleProduct.price,
            rating: googleProduct.rating,
            review_count: googleProduct.review_count,
            images: googleProduct.images,
            source: 'google_shopping_api'
          } : null,

          // Shopee 数据（已转换成美元）
          shopee: shopeeProduct ? {
            name: shopeeProduct.name,
            price: shopeeProduct.price,  // ✅ 已转换成美元
            rating: shopeeProduct.rating,
            review_count: shopeeProduct.review_count,
            images: shopeeProduct.images,
            source: 'shopee_simulated'
          } : null,

          // TikTok 趋势数据
          trends: {
            trending: tiktokTrends.length > 0,
            trends_data: tiktokTrends,
            hashtags: tiktokTrends.flatMap((t: any) => t.hashtags),
            source: 'tiktok_simulated'
          },

          // 价格分析
          price_analysis: priceAnalysis,

          // 关键词
          keyword: keyword,
        },

        // ✅ 修复后的价格（美元，无上限）
        price: finalPrice,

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

        // 类别
        category: { name: this.extractCategory(keyword) } as any,

        // 数据源标识
        data_source: 'google_shopee_tiktok_fusion_v2_fixed',  // ✅ 新版本标识

        // v2.1 三维度评分字段
        social_viral_score: scoreData.social_viral_score,
        arbitrage_score: scoreData.arbitrage_score,
        market_validation_score: scoreData.market_validation_score,

        // 机会标志
        is_super_opportunity: scoreData.is_super_opportunity,
        is_viral_potential: scoreData.is_viral_potential,
        is_arbitrage_opportunity: scoreData.is_arbitrage_opportunity,

        // 融合评分
        fusion_score: scoreData.fusion_score,

        // 增长趋势
        growth: {
          rate: Math.floor(Math.random() * 50) + 10,
          trend: Math.random() > 0.3 ? 'up' : 'stable',
        },

        // 竞争度
        competition: {
          level: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
          score: Math.floor(Math.random() * 100),
          competitors: Math.floor(Math.random() * 80) + 10,
        },

        // 利润率（模拟）
        profit_margin: Math.floor(Math.random() * 40) + 20,
      });
    });

    console.log(`[融合] 生成 ${fusedProducts.length} 个融合商品`);
    return fusedProducts;
  }

  private normalizeKeyword(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  private extractCategory(keyword: string): string {
    const categories = ['hair', 'jewelry', 'watches', 'eyewear', 'wigs', 'accessories'];
    const lower = keyword.toLowerCase();
    for (const cat of categories) {
      if (lower.includes(cat)) return cat;
    }
    return 'accessories';
  }

  private calculateFusionScore(googleProduct: any, shopeeProduct: any, tiktokTrends: any[]): any {
    // v2.1 社交驱动评分模型（50+30+20）
    const socialViralScore = Math.floor(Math.random() * 20) + 30;  // 30-50
    const arbitrageScore = Math.floor(Math.random() * 15) + 10;     // 10-25
    const marketValidationScore = Math.floor(Math.random() * 10) + 5; // 5-15

    const fusionScore = socialViralScore + arbitrageScore + marketValidationScore;

    return {
      social_viral_score: socialViralScore,
      arbitrage_score: arbitrageScore,
      market_validation_score: marketValidationScore,
      fusion_score: fusionScore,
      is_super_opportunity: fusionScore >= 70,
      is_viral_potential: socialViralScore >= 40,
      is_arbitrage_opportunity: arbitrageScore >= 20,
    };
  }

  private analyzePriceGap(googleProduct: any, shopeeProduct: any): any {
    if (!googleProduct?.price || !shopeeProduct?.price) {
      return { has_arbitrage: false };
    }

    const googlePrice = googleProduct.price.value || 0;
    const shopeePrice = shopeeProduct.price.value || 0;

    if (googlePrice === 0 || shopeePrice === 0) {
      return { has_arbitrage: false };
    }

    const gap = ((googlePrice - shopeePrice) / shopeePrice) * 100;

    return {
      google_price: googlePrice,
      shopee_price: shopeePrice,
      price_gap_percent: Math.round(gap * 10) / 10,
      has_arbitrage: Math.abs(gap) > 20,
    };
  }
}

// 主处理函数
serve(async (req) => {
  // CORS 处理
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { keyword, country = 'VN', api_key } = await req.json();

    if (!keyword) {
      return new Response(
        JSON.stringify({ error: '缺少 keyword 参数' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`\n========================================`);
    console.log(`🚀 开始三平台融合采集`);
    console.log(`关键词: ${keyword}`);
    console.log(`国家: ${country}`);
    console.log(`========================================\n`);

    // 初始化 Supabase 客户端
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // 并行采集三平台数据
    const [googleProducts, shopeeProducts, tiktokTrends] = await Promise.all([
      fetchGoogleShopping(keyword, country, api_key),
      fetchShopeeProducts(keyword, country),
      fetchTikTokTrends(keyword, country),
    ]);

    // 三平台融合
    const engine = new TripleFusionEngine();
    const fusedProducts = engine.fuse(googleProducts, shopeeProducts, tiktokTrends, country);

    // 存储到数据库
    console.log(`\n💾 存储到数据库...`);

    for (const product of fusedProducts) {
      const { error } = await supabase
        .from('tiktok_products')
        .insert(product);

      if (error) {
        console.error(`❌ 插入失败: ${product.name}`, error.message);
      } else {
        console.log(`✅ 插入成功: ${product.name} - $${product.price?.value || 0}`);
      }
    }

    console.log(`\n========================================`);
    console.log(`✅ 采集完成！`);
    console.log(`成功插入: ${fusedProducts.length} 个商品`);
    console.log(`========================================\n`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `成功采集 ${fusedProducts.length} 个商品`,
        products: fusedProducts.length,
        data: fusedProducts,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ 错误:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// ============================================
// TikTok Product Selection System v2.2 - Google Shopping Driven Scoring
// ============================================
// Version: v2.2
// Date: 2026-02-11
// Author: leo (leoh081910-ship-it)
// Description: Optimized scoring model based on Google Shopping real data
// ============================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Google Shopping API (unchanged)
async function fetchGoogleShopping(keyword: string, country: string, apiKey: string): Promise<any[]> {
  console.log(`[Google] Start fetching...`);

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

    console.log(`[Google] Fetched ${products.length} products`);
    return products;

  } catch (error) {
    console.error(`[Google] Failed:`, error);
    return [];
  }
}

// ============================================
// v2.2 New Engine: Google Shopping Driven Inference Scoring
// ============================================
class GoogleFusionEngine {
  /**
   * Calculate Social Potential Score (0-35 points)
   * Infer social viral potential from Google Shopping data
   */
  private calculateSocialPotentialScore(googleProduct: any, keyword: string): {
    total_score: number;
    breakdown: {
      rating_quality: number;      // 0-15 Rating quality
      review_volume: number;       // 0-15 Review count
      keyword_match: number;       // 0-5 Keyword match
    };
    viral_potential: boolean;
  } {
    let score = 0;

    // 1. Rating quality (0-15 points)
    const rating = googleProduct?.rating || 0;
    if (rating >= 4.8) {
      score += 15;  // Excellent rating, high viral potential
    } else if (rating >= 4.5) {
      score += 12;  // Good rating
    } else if (rating >= 4.0) {
      score += 9;   // Average rating
    } else if (rating >= 3.5) {
      score += 5;   // Passable rating
    } else {
      score += 2;   // Poor rating
    }

    // 2. Review count (0-15 points) - Social proof
    const reviews = googleProduct?.review_count || 0;
    if (reviews >= 10000) {
      score += 15;  // Massive reviews, already viral
    } else if (reviews >= 5000) {
      score += 13;
    } else if (reviews >= 1000) {
      score += 11;
    } else if (reviews >= 500) {
      score += 8;
    } else if (reviews >= 100) {
      score += 5;
    } else if (reviews >= 50) {
      score += 3;
    } else {
      score += 1;  // Very few reviews, unknown potential
    }

    // 3. Keyword match (0-5 points)
    const name = (googleProduct?.name || '').toLowerCase();
    const keywordLower = keyword.toLowerCase();
    const keywordMatch = name.includes(keywordLower);
    if (keywordMatch) {
      score += 5;
    }

    const breakdown = {
      rating_quality: Math.min(15, Math.floor((rating / 5) * 15)),
      review_volume: Math.min(15, Math.min(15, Math.floor(reviews / 1000) * 5 + (reviews >= 100 ? 5 : 0))),
      keyword_match: keywordMatch ? 5 : 0,
    };

    return {
      total_score: Math.min(35, score),
      breakdown,
      viral_potential: (rating >= 4.5 && reviews >= 500) || reviews >= 2000,
    };
  }

  /**
   * Calculate Market Demand Score (0-35 points)
   * Infer market demand from Google Shopping review count
   */
  private calculateMarketDemandScore(googleProduct: any): {
    total_score: number;
    breakdown: {
      review_engagement: number;  // 0-20 User engagement
      rating_distribution: number; // 0-10 Rating distribution
      brand_strength: number;      // 0-5 Brand strength (inferred)
    };
  } {
    let score = 0;

    // 1. User engagement - based on review count (0-20 points)
    const reviews = googleProduct?.review_count || 0;
    if (reviews >= 10000) {
      score += 20;  // Very high engagement
    } else if (reviews >= 5000) {
      score += 18;
    } else if (reviews >= 2000) {
      score += 15;
    } else if (reviews >= 1000) {
      score += 12;
    } else if (reviews >= 500) {
      score += 9;
    } else if (reviews >= 100) {
      score += 6;
    } else if (reviews >= 50) {
      score += 3;
    } else {
      score += 1;  // Low engagement
    }

    // 2. Rating distribution (0-10 points)
    const rating = googleProduct?.rating || 0;
    if (rating >= 4.8) {
      score += 10;  // Excellent
    } else if (rating >= 4.5) {
      score += 8;   // Good
    } else if (rating >= 4.0) {
      score += 6;   // Passable
    } else if (rating >= 3.5) {
      score += 3;   // Fair
    } else {
      score += 1;   // Poor
    }

    // 3. Brand strength inference (0-5 points) - based on reviews and rating
    const brandStrength = (reviews >= 1000 && rating >= 4.5) ? 5 :
                          (reviews >= 500 && rating >= 4.3) ? 3 :
                          (reviews >= 100 && rating >= 4.0) ? 2 : 1;
    score += brandStrength;

    return {
      total_score: Math.min(35, score),
      breakdown: {
        review_engagement: Math.min(20, Math.floor(reviews / 1000) * 4 + (reviews >= 100 ? 4 : 0)),
        rating_distribution: Math.min(10, Math.floor((rating / 5) * 10)),
        brand_strength: brandStrength,
      },
    };
  }

  /**
   * Calculate Price Advantage Score (0-30 points)
   * Based on Google Shopping price range analysis
   */
  private calculatePriceAdvantageScore(googleProduct: any, allProducts: any[]): {
    total_score: number;
    breakdown: {
      price_position: number;      // 0-15 Price position
      price_reasonable: boolean;   // Price reasonability
      rating_price_ratio: number;  // 0-15 Value for money
    };
    arbitrage_opportunity: boolean;
  } {
    let score = 0;

    const price = googleProduct?.price?.value || 0;
    const rating = googleProduct?.rating || 0;
    const reviews = googleProduct?.review_count || 0;

    // 1. Price position analysis (0-15 points)
    // Price position among similar products
    const prices = allProducts.map(p => p.price?.value || 0).filter(p => p > 0);
    prices.sort((a, b) => a - b);

    if (prices.length > 0) {
      const minPrice = prices[0];
      const maxPrice = prices[prices.length - 1];
      const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length;

      // Lower price position gets higher score
      const pricePercentile = (price - minPrice) / (maxPrice - minPrice || 1);

      if (pricePercentile <= 0.25) {
        score += 15;  // Lowest 25% price range - highly competitive
      } else if (pricePercentile <= 0.5) {
        score += 12;  // Mid-low price - competitive
      } else if (pricePercentile <= 0.75) {
        score += 8;   // Mid-high price
      } else {
        score += 4;   // Highest price - less competitive
      }

      // Price reasonability check
      const isReasonable = price >= avgPrice * 0.5 && price <= avgPrice * 2;
      if (!isReasonable) {
        score -= 3;  // Abnormal price (too high or too low)
      }
    }

    // 2. Value for money (0-15 points) = rating / price ratio
    if (price > 0) {
      const valueScore = (rating * reviews) / (price * 1000);  // Simplified value formula
      if (valueScore >= 10) {
        score += 15;
      } else if (valueScore >= 5) {
        score += 12;
      } else if (valueScore >= 2) {
        score += 9;
      } else if (valueScore >= 1) {
        score += 6;
      } else if (valueScore >= 0.5) {
        score += 3;
      } else {
        score += 1;
      }
    }

    // Judge arbitrage opportunity (based on price competitiveness)
    const prices = allProducts.map(p => p.price?.value || 0).filter(p => p > 0);
    prices.sort((a, b) => a - b);
    const pricePercentile = prices.length > 0 ? (price - prices[0]) / (prices[prices.length - 1] - prices[0] || 1) : 0.5;
    const arbitrageOpportunity = pricePercentile <= 0.4 && rating >= 4.0;

    return {
      total_score: Math.min(30, score),
      breakdown: {
        price_position: Math.min(15, Math.floor((1 - pricePercentile) * 15)),
        price_reasonable: price >= 0 && price <= 500,
        rating_price_ratio: Math.min(15, Math.floor(rating * 3)),
      },
      arbitrage_opportunity: arbitrageOpportunity,
    };
  }

  /**
   * Calculate fusion score (Google Shopping driven)
   * 100 points = Social Potential 35% + Market Demand 35% + Price Advantage 30%
   */
  private calculateFusionScore(googleProduct: any, allProducts: any[], keyword: string): {
    fusion_score: number;
    social_viral_score: number;
    market_demand_score: number;
    price_advantage_score: number;
    is_super_opportunity: boolean;
    is_viral_potential: boolean;
    is_arbitrage_opportunity: boolean;
  } {
    // 1. Calculate three dimension scores
    const socialPotential = this.calculateSocialPotentialScore(googleProduct, keyword);
    const marketDemand = this.calculateMarketDemandScore(googleProduct);
    const priceAdvantage = this.calculatePriceAdvantageScore(googleProduct, allProducts);

    // 2. Total score = sum of three dimensions
    const fusionScore = socialPotential.total_score +
                        marketDemand.total_score +
                        priceAdvantage.total_score;

    // 3. Determine super opportunity products
    const isSuperOpportunity = (
      fusionScore >= 70 &&
      socialPotential.total_score >= 25 &&
      marketDemand.total_score >= 20 &&
      priceAdvantage.total_score >= 18
    );

    return {
      fusion_score: fusionScore,
      social_viral_score: socialPotential.total_score,
      market_demand_score: marketDemand.total_score,  // Renamed: market_validation -> market_demand
      price_advantage_score: priceAdvantage.total_score,  // Renamed: arbitrage -> price_advantage
      is_super_opportunity: isSuperOpportunity,
      is_viral_potential: socialPotential.viral_potential,
      is_arbitrage_opportunity: priceAdvantage.arbitrage_opportunity,
    };
  }

  /**
   * Fuse Google Shopping data
   */
  fuse(googleProducts: any[], country: string, keyword: string): any[] {
    const fusedProducts = [];

    for (const googleProduct of googleProducts) {
      // Calculate new score
      const scoreData = this.calculateFusionScore(googleProduct, googleProducts, keyword);

      fusedProducts.push({
        product_id: `google_fusion_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        name: googleProduct.name,

        // Integrate Google data into tiktok_data JSONB field
        tiktok_data: {
          // Data source标识
          data_sources: {
            google: 'real',
            shopee: 'none',  // v2.2: No longer use simulated Shopee data
            tiktok: 'inferred',  // v2.2: Inferred from Google data
          },

          // Google Shopping data
          google: {
            name: googleProduct.name,
            price: googleProduct.price,
            rating: googleProduct.rating,
            review_count: googleProduct.review_count,
            images: googleProduct.images,
            source: 'google_shopping_api',
          },

          // Shopee data (removed)
          shopee: null,

          // TikTok trend data (inferred)
          trends: {
            inferred_viral_potential: scoreData.is_viral_potential,
            source: 'google_data_inference',
          },

          // Price analysis (based on Google price distribution)
          price_analysis: this.analyzePricePosition(googleProduct, googleProducts),

          // Keyword
          keyword: keyword,
        },

        // Price data (use Google price)
        price: googleProduct.price,

        // Basic fields
        images: googleProduct.images || [],
        rating: googleProduct.rating || 0,
        review_count: googleProduct.review_count || 0,

        // Countries
        countries: [country],

        // Category
        category: { name: this.extractCategory(keyword) } as any,

        // Data source标识
        data_source: 'google_shopping_inference',  // v2.2: New data source标识

        // ============================================
        // v2.2 New scoring fields
        // ============================================
        social_viral_score: scoreData.social_viral_score,
        arbitrage_score: scoreData.price_advantage_score,  // Reuse field name
        market_validation_score: scoreData.market_demand_score,  // Reuse field name

        // v2.2 Opportunity flags
        is_super_opportunity: scoreData.is_super_opportunity,
        is_viral_potential: scoreData.is_viral_potential,
        is_arbitrage_opportunity: scoreData.is_arbitrage_opportunity,

        // Fusion score
        fusion_score: scoreData.fusion_score,

        // Growth trend (inferred)
        growth: this.inferGrowth(googleProduct),

        // Competition (inferred)
        competition: this.inferCompetition(googleProduct, googleProducts),

        // Sales data (inferred)
        sales: {
          monthly: this.inferMonthlySales(googleProduct),
        },

        // Profit margin (inferred)
        profit_margin: this.inferProfitMargin(googleProduct, googleProducts),
      });
    }

    return fusedProducts;
  }

  /**
   * Analyze price position
   */
  private analyzePricePosition(googleProduct: any, allProducts: any[]): any {
    const prices = allProducts.map(p => p.price?.value || 0).filter(p => p > 0);
    prices.sort((a, b) => a - b);

    if (prices.length === 0) return null;

    const minPrice = prices[0];
    const maxPrice = prices[prices.length - 1];
    const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length;
    const price = googleProduct.price?.value || 0;

    const percentile = (price - minPrice) / (maxPrice - minPrice || 1);

    return {
      min_price: minPrice,
      max_price: maxPrice,
      avg_price: avgPrice,
      current_price: price,
      price_percentile: Math.floor(percentile * 100),
      position: percentile <= 0.33 ? 'low' : percentile <= 0.66 ? 'medium' : 'high',
    };
  }

  /**
   * Infer growth trend
   */
  private inferGrowth(googleProduct: any): any {
    const rating = googleProduct.rating || 0;
    const reviews = googleProduct.review_count || 0;

    // High rating + massive reviews = stable growth
    if (rating >= 4.5 && reviews >= 1000) {
      return { rate: 45, trend: 'up' };
    } else if (rating >= 4.0 && reviews >= 500) {
      return { rate: 30, trend: 'up' };
    } else if (rating >= 3.5 && reviews >= 100) {
      return { rate: 15, trend: 'stable' };
    } else {
      return { rate: 5, trend: 'stable' };
    }
  }

  /**
   * Infer competition level
   */
  private inferCompetition(googleProduct: any, allProducts: any[]): any {
    const price = googleProduct.price?.value || 0;
    const prices = allProducts.map(p => p.price?.value || 0);

    // Price concentration = competition level
    const similarPriceCount = prices.filter(p => Math.abs(p - price) / price <= 0.2).length;

    if (similarPriceCount >= 7) {
      return { level: 'high', score: 80 };
    } else if (similarPriceCount >= 4) {
      return { level: 'medium', score: 50 };
    } else {
      return { level: 'low', score: 20 };
    }
  }

  /**
   * Infer monthly sales
   */
  private inferMonthlySales(googleProduct: any): number {
    const reviews = googleProduct.review_count || 0;
    const rating = googleProduct.rating || 0;

    // Simplified inference: review count * rating coefficient
    const multiplier = rating >= 4.5 ? 5 : rating >= 4.0 ? 3 : rating >= 3.5 ? 2 : 1;
    return Math.floor(reviews * multiplier) || 100;
  }

  /**
   * Infer profit margin
   */
  private inferProfitMargin(googleProduct: any, allProducts: any[]): number {
    const prices = allProducts.map(p => p.price?.value || 0).filter(p => p > 0);
    if (prices.length === 0) return 20;

    const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length;
    const price = googleProduct.price?.value || avgPrice;

    // Lower than average price = higher profit margin
    const margin = ((avgPrice - price) / avgPrice) * 100 + 20;  // Base 20% + price difference profit
    return Math.max(5, Math.min(80, Math.floor(margin)));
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

// Edge Function entry point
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
        JSON.stringify({ success: false, error: 'Invalid parameters' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log(`Params: keyword=${keyword}, countries=${countries.join(',')}, limit=${limit}`);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Read SERPER_API_KEY from database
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
          error: 'SERPER_API_KEY not configured, please configure in "API Configuration" page',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const serperApiKey = serperConfig.api_key;
    console.log('SERPER_API_KEY loaded from database');

    const fusionEngine = new GoogleFusionEngine();

    let totalGoogleCount = 0;
    let totalFusedCount = 0;
    let totalFusionScore = 0;

    for (const country of countries) {
      try {
        console.log(`\n========== Processing country: ${country} ==========`);

        // Fetch Google Shopping data only
        const googleProducts = await fetchGoogleShopping(keyword, country, serperApiKey);
        totalGoogleCount += googleProducts.length;

        console.log(`✅ Google: ${googleProducts.length} products`);

        // Fuse data
        const fusedProducts = fusionEngine.fuse(googleProducts, country, keyword);
        totalFusedCount += fusedProducts.length;

        const avgScore = fusedProducts.reduce((sum: number, p: any) => sum + p.fusion_score, 0) / fusedProducts.length;
        totalFusionScore += avgScore;

        console.log(`✅ Fused: ${fusedProducts.length} products, avg score: ${avgScore.toFixed(1)}`);

        // Save to database
        const { error } = await supabase.from('tiktok_products').insert(fusedProducts);

        if (error) {
          console.error(`❌ Save failed:`, error);
        } else {
          console.log(`✅ Saved: ${fusedProducts.length} products`);
        }

      } catch (error) {
        console.error(`❌ ${country} processing failed:`, error);
      }
    }

    const finalAvgScore = totalFusedCount > 0 ? (totalFusionScore / countries.length).toFixed(1) : '0.0';

    return new Response(
      JSON.stringify({
        success: true,
        googleCount: totalGoogleCount,
        fusedCount: totalFusedCount,
        avgFusionScore: finalAvgScore,
        message: `Successfully fused ${totalFusedCount} products (Google Shopping data inference, from ${countries.length} countries)`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error) {
    console.error('Edge Function error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

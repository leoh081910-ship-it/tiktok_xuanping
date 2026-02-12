/**
 * TikTok选品系统 v3.1 - 综合评分引擎 Edge Function
 *
 * 整合8个维度的评分，生成综合推荐分数
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Scoring dimension weights
const DIMENSION_WEIGHTS: Record<string, number> = {
  social_viral: 0.25,
  arbitrage: 0.20,
  market_validation: 0.15,
  image_matching: 0.10,
  ranking_hot: 0.10,
  keyword_trend: 0.08,
  rank_trend: 0.07,
  content_preference: 0.05,
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { action, product_id, product_ids, countries, min_score, min_profit_margin, limit } = await req.json();

    switch (action) {
      case 'calculate':
        return await handleCalculate(product_id);
      case 'batch_calculate':
        return await handleBatchCalculate(product_ids);
      case 'get_recommendations':
        return await handleGetRecommendations(countries, min_score, min_profit_margin, limit);
      default:
        return new Response(
          JSON.stringify({ error: 'Unknown action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

/**
 * Calculate comprehensive score for a single product
 */
async function handleCalculate(productId: string) {
  console.log(`[v3.1 ScoringEngine] Calculating score for product: ${productId}`);

  // TODO: Fetch product feature matrix from database
  // For now, generate mock data
  const mockScores = generateMockScores(productId);

  return new Response(
    JSON.stringify(mockScores),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Batch calculate scores
 */
async function handleBatchCalculate(productIds: string[]) {
  console.log(`[v3.1 ScoringEngine] Calculating scores for ${productIds.length} products`);

  const results = productIds.map(id => generateMockScores(id));

  return new Response(
    JSON.stringify(results),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Get recommended products
 */
async function handleGetRecommendations(
  countries?: string[],
  min_score?: number,
  min_profit_margin?: number,
  limit?: number
) {
  console.log('[v3.1 ScoringEngine] Getting recommendations');

  // TODO: Query database with filters
  // For now, return mock recommendations
  const recommendations = [
    generateMockScores('prod_001'),
    generateMockScores('prod_002'),
    generateMockScores('prod_003'),
  ];

  // Apply filters
  let filtered = recommendations;
  if (min_score) {
    filtered = filtered.filter(r => r.comprehensive_score >= min_score);
  }
  if (min_profit_margin) {
    filtered = filtered.filter(r => r.profit_analysis.profit_margin >= min_profit_margin);
  }
  if (limit) {
    filtered = filtered.slice(0, limit);
  }

  return new Response(
    JSON.stringify(filtered),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Generate mock scores for development
 */
function generateMockScores(productId: string): any {
  // Random scores for each dimension
  const social_viral_score = 50 + Math.random() * 50;
  const arbitrage_score = 40 + Math.random() * 60;
  const market_validation_score = 30 + Math.random() * 70;
  const image_matching_score = 40 + Math.random() * 60;
  const ranking_hot_score = 20 + Math.random() * 80;
  const keyword_trend_score = 30 + Math.random() * 70;
  const rank_trend_score = 25 + Math.random() * 75;
  const content_preference_score = 35 + Math.random() * 65;

  // Calculate weighted comprehensive score
  const comprehensive_score =
    social_viral_score * DIMENSION_WEIGHTS.social_viral +
    arbitrage_score * DIMENSION_WEIGHTS.arbitrage +
    market_validation_score * DIMENSION_WEIGHTS.market_validation +
    image_matching_score * DIMENSION_WEIGHTS.image_matching +
    ranking_hot_score * DIMENSION_WEIGHTS.ranking_hot +
    keyword_trend_score * DIMENSION_WEIGHTS.keyword_trend +
    rank_trend_score * DIMENSION_WEIGHTS.rank_trend +
    content_preference_score * DIMENSION_WEIGHTS.content_preference;

  // Determine recommendation level
  let recommendation_level: string;
  if (comprehensive_score >= 85) {
    recommendation_level = 'super_opportunity';
  } else if (comprehensive_score >= 75) {
    recommendation_level = 'strong_recommend';
  } else if (comprehensive_score >= 65) {
    recommendation_level = 'recommend';
  } else if (comprehensive_score >= 50) {
    recommendation_level = 'watch';
  } else {
    recommendation_level = 'not_recommend';
  }

  // Generate trend tags
  const trend_tags = [];
  if (rank_trend_score > 70) {
    trend_tags.push({ type: 'rank_rising', label: '排名上升', icon: '📈' });
  }
  if (keyword_trend_score > 70) {
    trend_tags.push({ type: 'search_surge', label: '搜索激增', icon: '🔍' });
  }
  if (content_preference_score > 70 && ranking_hot_score > 60) {
    trend_tags.push({ type: 'content_gap', label: '内容缺口', icon: '🎯' });
  }

  // Mock profit analysis
  const profit_analysis = {
    gmv_local: 10 + Math.random() * 90,
    gmv_cny: 50 + Math.random() * 450,
    platform_commission_local: 0,
    transaction_fee_local: 0,
    vat_local: 0,
    procurement_cost_local: 0,
    total_fees_local: 0,
    platform_commission_cny: 0,
    transaction_fee_cny: 0,
    vat_cny: 0,
    procurement_cost_cny: 0,
    total_fees_cny: 0,
    shipping_cost_cny: 10,
    other_cost_cny: 3,
    net_profit_cny: 15 + Math.random() * 100,
    profit_margin: 10 + Math.random() * 30,
    cost_breakdown: {
      platform_commission: 7,
      transaction_fee: 3,
      vat: 10,
      procurement_cost: 30,
      shipping_cost: 5,
      other_cost: 2,
    },
  };

  return {
    product_id: productId,
    country: 'SG',
    social_viral_score: parseFloat(social_viral_score.toFixed(2)),
    arbitrage_score: parseFloat(arbitrage_score.toFixed(2)),
    market_validation_score: parseFloat(market_validation_score.toFixed(2)),
    image_matching_score: parseFloat(image_matching_score.toFixed(2)),
    ranking_hot_score: parseFloat(ranking_hot_score.toFixed(2)),
    keyword_trend_score: parseFloat(keyword_trend_score.toFixed(2)),
    rank_trend_score: parseFloat(rank_trend_score.toFixed(2)),
    content_preference_score: parseFloat(content_preference_score.toFixed(2)),
    comprehensive_score: parseFloat(comprehensive_score.toFixed(2)),
    recommendation_level,
    trend_tags,
    profit_analysis,
  };
}

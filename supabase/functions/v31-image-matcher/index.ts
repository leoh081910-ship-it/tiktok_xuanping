/**
 * TikTok选品系统 v3.1 - 图片匹配引擎 Edge Function
 *
 * 包装 ImageMatcher，提供 Supabase Edge Function 接口
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { action, image_url, k, product_ids } = await req.json();

    switch (action) {
      case 'initialize':
        return await handleInitialize();
      case 'find_similar':
        return await handleFindSimilar(image_url, k);
      case 'batch_generate_features':
        return await handleBatchGenerateFeatures(product_ids);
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
 * Handle CLIP model initialization
 */
async function handleInitialize() {
  console.log('[v3.1 ImageMatcher] Initializing CLIP model...');

  // TODO: Load CLIP model using Transformers.js
  // For now, return mock response
  await new Promise(resolve => setTimeout(resolve, 1000));

  return new Response(
    JSON.stringify({
      success: true,
      message: 'CLIP model initialized successfully (mock)',
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Handle find similar products
 */
async function handleFindSimilar(imageUrl: string, k: number = 5) {
  console.log(`[v3.1 ImageMatcher] Finding Top-${k} similar products for: ${imageUrl}`);

  // TODO: Use ImageMatchingEngine to find similar products
  // For now, return mock response
  const mockResults = [
    { product_id: 'prod_001', similarity: 0.92, image_url: 'https://example.com/1.jpg' },
    { product_id: 'prod_002', similarity: 0.88, image_url: 'https://example.com/2.jpg' },
    { product_id: 'prod_003', similarity: 0.85, image_url: 'https://example.com/3.jpg' },
    { product_id: 'prod_004', similarity: 0.82, image_url: 'https://example.com/4.jpg' },
    { product_id: 'prod_005', similarity: 0.79, image_url: 'https://example.com/5.jpg' },
  ].slice(0, k);

  return new Response(
    JSON.stringify(mockResults),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Handle batch generate image features
 */
async function handleBatchGenerateFeatures(productIds: string[]) {
  console.log(`[v3.1 ImageMatcher] Generating features for ${productIds.length} products`);

  // TODO: Use ImageMatchingEngine to generate features
  // For now, return mock response
  const mockFeatures: Record<string, any> = {};
  for (const id of productIds) {
    mockFeatures[id] = {
      avg_clip_similarity: 0.75 + Math.random() * 0.2,
      top5_similar_products: ['prod_001', 'prod_002', 'prod_003', 'prod_004', 'prod_005'],
      image_quality_score: 70 + Math.random() * 25,
    };
  }

  return new Response(
    JSON.stringify(mockFeatures),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

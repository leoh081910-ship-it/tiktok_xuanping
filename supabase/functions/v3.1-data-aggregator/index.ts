/**
 * TikTok选品系统 v3.1 - 数据聚合引擎 Edge Function
 *
 * 包装 DataAggregator，提供 Supabase Edge Function 接口
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

// Import v3.1 engines (from project files)
// NOTE: In production, these would be bundled with the function

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { action, countries, task_id } = await req.json();

    switch (action) {
      case 'collect_all':
        return await handleCollectAll(countries);
      case 'get_status':
        return await handleGetStatus(task_id);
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
 * Handle batch data collection
 */
async function handleCollectAll(countries: string[]) {
  // Initialize Supabase client
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  console.log('[v3.1 Aggregator] Starting batch collection for:', countries);

  // TODO: Import and use DataCollectionOrchestrator
  // For now, return a mock response
  const result = {
    total_sources: 14,
    successful_sources: 10,
    failed_sources: 4,
    total_products: 1500,
    results: [],
    completed_at: new Date().toISOString(),
  };

  // Store result in database for async polling
  const taskId = `task_${Date.now()}`;
  await supabase.from('v3.1_collection_tasks').insert({
    task_id: taskId,
    status: 'completed',
    result: result,
  });

  return new Response(
    JSON.stringify({ task_id: taskId, ...result }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Handle get status request
 */
async function handleGetStatus(taskId: string) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const { data, error } = await supabase
    .from('v3.1_collection_tasks')
    .select('*')
    .eq('task_id', taskId)
    .single();

  if (error || !data) {
    return new Response(
      JSON.stringify({ error: 'Task not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify(data),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

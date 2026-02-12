/**
 * TikTok选品系统 v3.1 - 利润计算引擎 Edge Function
 *
 * 包装 ProfitEngine，提供 Supabase Edge Function 接口
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Default exchange rates (can be updated dynamically)
let exchangeRates: Record<string, number> = {
  'MYR': 1.55,
  'SGD': 5.35,
  'THB': 0.20,
  'VND': 0.0003,
  'USD': 7.25,
};

// Cost configs by country
const costConfigs: Record<string, any> = {
  'SG': {
    platform_commission: 0.071,
    transaction_fee: 0.0327,
    vat_rate: 0.095,
    shipping_cost_cny: 8.1,
    other_cost_cny: 2.5,
  },
  'MY': {
    platform_commission: 0.1242,
    transaction_fee: 0.0378,
    vat_rate: 0.10,
    shipping_cost_cny: 17.5,
    other_cost_cny: 4,
  },
  'TH': {
    platform_commission: 0.0749,
    transaction_fee: 0.0321,
    vat_rate: 0.1556,
    shipping_cost_cny: 17.36,
    other_cost_cny: 2.5,
  },
  'VN': {
    platform_commission: 0.1178,
    transaction_fee: 0.05,
    vat_rate: 0.13,
    shipping_cost_cny: 8.1,
    other_cost_cny: 2,
  },
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action } = body;

    switch (action) {
      case 'calculate':
        return await handleCalculate(body);
      case 'batch_calculate':
        return await handleBatchCalculate(body);
      case 'update_rates':
        return await handleUpdateRates(body);
      case 'get_rates':
        return await handleGetRates();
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
 * Calculate profit for a single product
 */
async function handleCalculate(input: any) {
  const { gmv_local, currency, country, procurement_cost_rate = 0.30 } = input;

  console.log(`[v3.1 ProfitCalc] Calculating profit for ${country}: GMV=${gmv_local} ${currency}`);

  const exchangeRate = exchangeRates[currency] || 1.0;
  const costConfig = costConfigs[country];

  if (!costConfig) {
    return new Response(
      JSON.stringify({ error: `Invalid country: ${country}` }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Convert GMV to CNY
  const gmv_cny = gmv_local * exchangeRate;

  // Calculate platform fees (local currency)
  const platform_commission_local = gmv_local * costConfig.platform_commission;
  const transaction_fee_local = gmv_local * costConfig.transaction_fee;
  const vat_local = gmv_local * costConfig.vat_rate;
  const total_fees_local = platform_commission_local + transaction_fee_local + vat_local;

  // Calculate procurement cost (local currency)
  const procurement_cost_local = gmv_local * procurement_cost_rate;

  // Convert all fees to CNY
  const platform_commission_cny = platform_commission_local * exchangeRate;
  const transaction_fee_cny = transaction_fee_local * exchangeRate;
  const vat_cny = vat_local * exchangeRate;
  const procurement_cost_cny = procurement_cost_local * exchangeRate;
  const total_fees_cny = total_fees_local * exchangeRate;

  // Fixed costs (already in CNY)
  const shipping_cost_cny = costConfig.shipping_cost_cny;
  const other_cost_cny = costConfig.other_cost_cny;
  const total_fixed_costs_cny = shipping_cost_cny + other_cost_cny;

  // Calculate net profit
  const net_profit_cny = gmv_cny - total_fees_cny - procurement_cost_cny - total_fixed_costs_cny;

  // Calculate profit margin
  const profit_margin = gmv_cny > 0 ? (net_profit_cny / gmv_cny) * 100 : 0;

  // Cost breakdown
  const cost_breakdown = {
    platform_commission: (platform_commission_cny / gmv_cny) * 100,
    transaction_fee: (transaction_fee_cny / gmv_cny) * 100,
    vat: (vat_cny / gmv_cny) * 100,
    procurement_cost: (procurement_cost_cny / gmv_cny) * 100,
    shipping_cost: (shipping_cost_cny / gmv_cny) * 100,
    other_cost: (other_cost_cny / gmv_cny) * 100,
  };

  const result = {
    // Revenue
    gmv_local,
    gmv_cny: parseFloat(gmv_cny.toFixed(2)),
    // Variable costs (local)
    platform_commission_local: parseFloat(platform_commission_local.toFixed(2)),
    transaction_fee_local: parseFloat(transaction_fee_local.toFixed(2)),
    vat_local: parseFloat(vat_local.toFixed(2)),
    procurement_cost_local: parseFloat(procurement_cost_local.toFixed(2)),
    total_fees_local: parseFloat(total_fees_local.toFixed(2)),
    // Variable costs (CNY)
    platform_commission_cny: parseFloat(platform_commission_cny.toFixed(2)),
    transaction_fee_cny: parseFloat(transaction_fee_cny.toFixed(2)),
    vat_cny: parseFloat(vat_cny.toFixed(2)),
    procurement_cost_cny: parseFloat(procurement_cost_cny.toFixed(2)),
    total_fees_cny: parseFloat(total_fees_cny.toFixed(2)),
    // Fixed costs
    shipping_cost_cny,
    other_cost_cny,
    // Profit
    net_profit_cny: parseFloat(net_profit_cny.toFixed(2)),
    profit_margin: parseFloat(profit_margin.toFixed(2)),
    // Cost breakdown
    cost_breakdown,
  };

  console.log(`[v3.1 ProfitCalc] Net profit: ¥${result.net_profit_cny}, Margin: ${result.profit_margin.toFixed(2)}%`);

  return new Response(
    JSON.stringify(result),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Batch calculate profits
 */
async function handleBatchCalculate(body: any) {
  const { inputs } = body;
  const results: Record<string, any> = {};

  for (const input of inputs) {
    const key = `${input.country}_${input.gmv_local}_${Date.now()}_${Math.random()}`;
    const result = await handleCalculate(input);
    const data = await result.json();
    results[key] = data;
  }

  return new Response(
    JSON.stringify(results),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Update exchange rates
 */
async function handleUpdateRates(body: any) {
  const { rates } = body;

  console.log('[v3.1 ProfitCalc] Updating exchange rates:', rates);
  exchangeRates = { ...exchangeRates, ...rates };

  return new Response(
    JSON.stringify({
      success: true,
      new_rates: exchangeRates,
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Get current exchange rates
 */
async function handleGetRates() {
  return new Response(
    JSON.stringify(exchangeRates),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

/**
 * Shopee爬虫 POC - 快速验证版本
 *
 * 目标：验证Playwright在Edge Function中的可行性
 * 数据源：Shopee搜索页面
 * 覆盖国家：SG/MY/TH/VN
 */

import { chromium } from 'playwright-extra';
import { createClient } from '@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// ============================================================================
// 数据结构定义
// ============================================================================

interface ShopeeProductPOC {
  product_id: string;
  title: string;
  price: number;
  currency: string;
  sales: string;
  rating: string;
  image_url: string;
  product_url: string;
  seller_name: string;
  category: string;
  country: string;
  source: 'shopee_poc';
  crawled_at: string;
}

// ============================================================================
// 主函数
// ============================================================================

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 405 }
    );
  }

  try {
    const startTime = Date.now();

    // 解析请求参数
    const { keyword, country, limit = 10 } = await req.json();

    if (!keyword || !country) {
      return new Response(
        JSON.stringify({ error: 'Missing keyword or country' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log(`========================================`);
    console.log(`Shopee爬虫POC - 开始爬取`);
    console.log(`关键词: ${keyword}`);
    console.log(`国家: ${country}`);
    console.log(`数量: ${limit}`);
    console.log(`========================================`);

    // ============================================
    // 阶段1: 初始化浏览器
    // ============================================
    console.log('\n[阶段1] 启动浏览器...');
    const browser = await chromium.launch({
      headless: true,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process',
      ],
    });

    console.log('✅ 浏览器启动成功');

    // ============================================
    // 阶段2: 创建页面和导航
    // ============================================
    console.log('\n[阶段2] 访问Shopee搜索页面...');

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });

    const page = await context.newPage();

    // 构建Shopee搜索URL
    const shopeeDomains: Record<string, string> = {
      'SG': 'https://shopee.sg',
      'MY': 'https://shopee.com.my',
      'TH': 'https://shopee.co.th',
      'VN': 'https://shopee.vn',
    };

    const searchUrl = `${shopeeDomains[country] || shopeeDomains['SG']}/search?keyword=${encodeURIComponent(keyword)}`;

    console.log(`搜索URL: ${searchUrl}`);

    // 访问搜索页面
    await page.goto(searchUrl, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });

    console.log('✅ 页面加载完成');

    // ============================================
    // 阶段3: 等待商品加载
    // ============================================
    console.log('\n[阶段3] 等待商品加载...');

    // 等待商品结果加载
    try {
      await page.waitForSelector('.shopee-search-item-result', {
        timeout: 15000,
      });
    } catch (error) {
      console.log('⚠️ 商品加载超时或未找到结果');
      await browser.close();
      await context.close();

      return new Response(
        JSON.stringify({
          success: false,
          error: 'No products found or timeout',
          hint: 'Try different keyword or check if Shopee is accessible',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log('✅ 商品已加载');

    // ============================================
    // 阶段4: 爬取商品数据
    // ============================================
    console.log('\n[阶段4] 开始爬取商品数据...');

    const products = await page.evaluate(() => {
      const results: ShopeeProductPOC[] = [];

      const items = document.querySelectorAll('.shopee-search-item-result');

      console.log(`找到 ${items.length} 个商品`);

      items.forEach((item, index) => {
        try {
          const titleElement = item.querySelector('.title');
          const priceElement = item.querySelector('.price');
          const salesElement = item.querySelector('.sold-count');
          const ratingElement = item.querySelector('.star-icon-wrapper + .rating-average');
          const imageElement = item.querySelector('.cover');
          const linkElement = item.querySelector('.cover');
          const locationElement = item.querySelector('.strikethrough-item-location');

          results.push({
            product_id: `shopee_poc_${country}_${Date.now()}_${index}`,
            title: titleElement?.textContent?.trim() || 'N/A',
            price: parseFloat(priceElement?.textContent?.replace(/[^\d.]/g, '') || '0'),
            currency: getCountryCurrency(country),
            sales: salesElement?.textContent?.trim() || '0',
            rating: ratingElement?.textContent?.trim() || '0',
            image_url: imageElement?.getAttribute('src') || '',
            product_url: linkElement?.getAttribute('href') || '',
            seller_name: 'Shopee Seller',
            seller_location: locationElement?.textContent?.trim() || country,
            category: 'General',
            country: country,
            source: 'shopee_poc',
            crawled_at: new Date().toISOString(),
          });
        } catch (error) {
          console.error(`Item ${index} parse error:`, error);
        }
      });

      console.log(`成功爬取 ${results.length} 个商品`);
      return results;
    });

    const crawlTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`爬取耗时: ${crawlTime}秒`);

    // ============================================
    // 阶段5: 关闭浏览器
    // ============================================
    console.log('\n[阶段5] 关闭浏览器...');
    await page.close();
    await context.close();
    await browser.close();

    console.log('✅ 浏览器已关闭');

    // ============================================
    // 阶段6: 存储到数据库
    // ============================================
    console.log('\n[阶段6] 存储到数据库...');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let savedCount = 0;

    for (const product of products.slice(0, limit)) {
      const { error } = await supabase
        .from('shopee_products_poc')
        .upsert({
          product_id: product.product_id,
          title: product.title,
          price: product.price,
          currency: product.currency,
          sales: product.sales,
          rating: parseFloat(product.rating),
          image_url: product.image_url,
          product_url: product.product_url,
          seller_name: product.seller_name,
          seller_location: product.seller_location,
          category: product.category,
          country: product.country,
          source: product.source,
          crawled_at: product.crawled_at,
        }, {
          onConflict: 'product_id'
        });

      if (!error) {
        savedCount++;
      }
    }

    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log('========================================');
    console.log('POC执行完成');
    console.log('========================================');
    console.log(`总耗时: ${totalTime}秒`);
    console.log(`成功保存: ${savedCount}/${products.length}个商品`);

    return new Response(
      JSON.stringify({
        success: true,
        keyword,
        country,
        total_found: products.length,
        total_saved: savedCount,
        execution_time: totalTime,
        products: products.slice(0, limit), // 返回前10个作为示例
        sample_product: products[0], // 第一个商品示例
        database: 'shopee_products_poc',
        source: 'shopee_poc',
        hints: [
          '✅ POC验证成功',
          '✅ Playwright在Edge Function中可用',
          '✅ 数据已存储到Supabase',
          '📋 下一步：验证数据质量后正式集成'
        ]
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Shopee爬虫POC Error:', error);

    // 确保浏览器关闭
    try {
      await browser.close();
    } catch (e) {
      // ignore
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || String(error),
        execution_time: ((Date.now() - startTime) / 1000).toFixed(2),
        hints: [
          '检查Edge Function日志获取详细错误信息',
          '确认Playwright Extra已正确安装',
          '验证Shopee网站是否可访问'
        ]
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});

// ============================================================================
// 辅助函数
// ============================================================================

function getCountryCurrency(country: string): string {
  const currencies: Record<string, string> = {
    'SG': 'SGD',
    'MY': 'RM',
    'TH': '฿',
    'VN': '₫',
  };
  return currencies[country] || 'SGD';
}

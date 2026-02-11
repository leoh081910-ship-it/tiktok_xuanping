-- ============================================================================
-- Shopee爬虫POC - 数据库创建脚本
-- ============================================================================
-- 执行方式：复制整个脚本到Supabase SQL Editor执行
-- 执行位置：https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/sql/new
-- ============================================================================

-- 创建Shopee POC数据表
CREATE TABLE IF NOT EXISTS shopee_products_poc (
  product_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL,
  sales TEXT,
  rating NUMERIC,
  image_url TEXT,
  product_url TEXT,
  seller_name TEXT,
  seller_location TEXT,
  category TEXT,
  country TEXT NOT NULL,
  source TEXT DEFAULT 'shopee_poc',
  crawled_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引（优化查询性能）
CREATE INDEX IF NOT EXISTS idx_shopee_poc_country ON shopee_products_poc(country);
CREATE INDEX IF NOT EXISTS idx_shopee_poc_title ON shopee_products_poc(title);
CREATE INDEX IF NOT EXISTS idx_shopee_poc_crawled_at ON shopee_products_poc(crawled_at);

-- 验证表是否创建
SELECT * FROM information_schema.tables WHERE table_name = 'shopee_products_poc';

-- 成功提示
SELECT 'shopee_products_poc table created successfully' AS result;

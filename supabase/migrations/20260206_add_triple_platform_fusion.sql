-- 添加三平台融合数据源支持
-- Google Shopping + Shopee + TikTok 三平台融合

-- 1. 修改 data_source 约束，添加三平台融合数据源
ALTER TABLE tiktok_products
DROP CONSTRAINT IF EXISTS tiktok_products_data_source_check;

ALTER TABLE tiktok_products
ADD CONSTRAINT tiktok_products_data_source_check
CHECK (data_source IN (
  'echotik',
  'fastmoss',
  'shopee_tiktok_fusion',
  'google_shopee_tiktok_fusion',  -- 新增：三平台融合
  'scraperapi_real'
));

-- 2. 添加注释
COMMENT ON COLUMN tiktok_products.data_source IS
'数据来源: echotik, fastmoss, shopee_tiktok_fusion (双平台), google_shopee_tiktok_fusion (三平台), scraperapi_real';

-- 3. 验证约束
SELECT
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'tiktok_products'::regclass
  AND conname = 'tiktok_products_data_source_check';

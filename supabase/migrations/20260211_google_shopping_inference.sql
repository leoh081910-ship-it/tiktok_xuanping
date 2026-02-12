-- ============================================
-- TikTok Product Selection System v2.2 - Google Shopping Inference Data Source
-- ============================================
-- Version: v2.2
-- Date: 2026-02-11
-- Author: leo (leoh081910-ship-it)
-- Description: Add Google Shopping inference scoring data source
-- ============================================

-- 1. Add new data source to constraint
ALTER TABLE tiktok_products
DROP CONSTRAINT IF EXISTS tiktok_products_data_source_check;

ALTER TABLE tiktok_products
ADD CONSTRAINT tiktok_products_data_source_check
CHECK (data_source IN (
  'echotik',
  'fastmoss',
  'shopee_tiktok_fusion',
  'google_shopee_tiktok_fusion',
  'google_shopping_inference',  -- v2.2 new: Google Shopping inference scoring
  'scraperapi_real'
));

-- 2. Add comments
COMMENT ON COLUMN tiktok_products.data_source IS
'Data source: echotik, fastmoss, shopee_tiktok_fusion (dual platform), google_shopee_tiktok_fusion (triple platform), google_shopping_inference (v2.2: Google Shopping inference scoring), scraperapi_real';

-- 3. Create index
CREATE INDEX IF NOT EXISTS idx_tiktok_products_data_source_google_inference
  ON tiktok_products(data_source, fusion_score DESC)
  WHERE data_source = 'google_shopping_inference';

-- 4. Update scoring field comments (v2.2 semantic adjustment)
COMMENT ON COLUMN tiktok_products.social_viral_score IS
'v2.2: Social potential score (0-35 points), inferred from Google Shopping rating and review count';

COMMENT ON COLUMN tiktok_products.arbitrage_score IS
'v2.2: Price advantage score (0-30 points), based on Google Shopping price range analysis';

COMMENT ON COLUMN tiktok_products.market_validation_score IS
'v2.2: Market demand score (0-35 points), inferred from Google Shopping review count';

-- 5. Verify migration
SELECT
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'tiktok_products'::regclass
  AND conname = 'tiktok_products_data_source_check';

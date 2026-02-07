-- ============================================
-- TikTok选品系统 v2.1 - 社交驱动评分模型升级
-- ============================================
-- 版本: v2.1
-- 日期: 2026-02-07
-- 作者: leo (leoh081910-ship-it)
-- 描述: 添加三维度评分字段和超级机会商品标志
-- ============================================

-- 1. 添加三维度得分字段
ALTER TABLE tiktok_products
ADD COLUMN IF NOT EXISTS social_viral_score INTEGER DEFAULT 0
  CHECK (social_viral_score >= 0 AND social_viral_score <= 50),

ADD COLUMN IF NOT EXISTS arbitrage_score INTEGER DEFAULT 0
  CHECK (arbitrage_score >= 0 AND arbitrage_score <= 30),

ADD COLUMN IF NOT EXISTS market_validation_score INTEGER DEFAULT 0
  CHECK (market_validation_score >= 0 AND market_validation_score <= 20);

-- 2. 添加超级机会商品标志
ALTER TABLE tiktok_products
ADD COLUMN IF NOT EXISTS is_super_opportunity BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_viral_potential BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_arbitrage_opportunity BOOLEAN DEFAULT false;

-- 3. 创建索引（优化查询性能）
CREATE INDEX IF NOT EXISTS idx_tiktok_products_social_viral_score
  ON tiktok_products(social_viral_score DESC);

CREATE INDEX IF NOT EXISTS idx_tiktok_products_is_super_opportunity
  ON tiktok_products(is_super_opportunity DESC, fusion_score DESC);

CREATE INDEX IF NOT EXISTS idx_tiktok_products_arbitrage_score
  ON tiktok_products(arbitrage_score DESC);

CREATE INDEX IF NOT EXISTS idx_tiktok_products_market_validation_score
  ON tiktok_products(market_validation_score DESC);

-- 4. 添加注释
COMMENT ON COLUMN tiktok_products.social_viral_score IS
  '社交爆火得分 (0-50分)，权重50%，包含TikTok热度、标签参与度、内容趋势性、关键词匹配';

COMMENT ON COLUMN tiktok_products.arbitrage_score IS
  '价差套利得分 (0-30分)，权重30%，包含利润率、价差绝对值、价格合理性';

COMMENT ON COLUMN tiktok_products.market_validation_score IS
  '市场验证得分 (0-20分)，权重20%，包含Shopee销量、用户评分、评价数、转化证明';

COMMENT ON COLUMN tiktok_products.is_super_opportunity IS
  '是否超级机会商品：fusion_score >= 70 AND social_viral_score >= 35 AND arbitrage_score >= 18 AND market_validation_score >= 12';

COMMENT ON COLUMN tiktok_products.is_viral_potential IS
  '是否有病毒传播潜力：社交爆火得分 >= 35';

COMMENT ON COLUMN tiktok_products.is_arbitrage_opportunity IS
  '是否套利机会：利润率 >= 15%';

-- 5. 验证迁移
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'tiktok_products'
  AND column_name IN (
    'social_viral_score',
    'arbitrage_score',
    'market_validation_score',
    'is_super_opportunity',
    'is_viral_potential',
    'is_arbitrage_opportunity'
  )
ORDER BY ordinal_position;

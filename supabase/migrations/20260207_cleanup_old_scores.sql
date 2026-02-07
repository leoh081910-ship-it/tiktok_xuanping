-- 清理旧数据的fusion_score，确保与新的三维度评分一致
-- 只清理那些有fusion_score但没有对应三维度评分的记录

UPDATE tiktok_products
SET fusion_score = social_viral_score + arbitrage_score + market_validation_score
WHERE fusion_score IS NOT NULL
  AND fusion_score != (social_viral_score + arbitrage_score + market_validation_score);

-- 查看更新后的结果
SELECT
  product_id,
  name,
  fusion_score,
  social_viral_score,
  arbitrage_score,
  market_validation_score,
  (social_viral_score + arbitrage_score + market_validation_score) as calculated_fusion,
  is_super_opportunity,
  is_viral_potential,
  is_arbitrage_opportunity
FROM tiktok_products
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- TikTok选品系统 v2.1 - RLS策略配置
-- ============================================
-- 日期: 2026-02-07
-- 描述: 为ANON_KEY配置读取权限，允许前端访问新的评分字段
-- ============================================

-- 1. 检查当前RLS策略
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'tiktok_products'
ORDER BY policyname;

-- 2. 为ANON_KEY和authenticated用户添加SELECT权限
-- 允许前端读取新的评分字段

CREATE POLICY "允许所有人读取商品（v2.1评分字段）"
ON tiktok_products
FOR SELECT
TO anon, authenticated
USING (true);

-- 3. 验证策略已创建
SELECT
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'tiktok_products'
  AND policyname = '允许所有人读取商品（v2.1评分字段）';

-- 4. 检查表权限
SELECT
  grantee,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_name = 'tiktok_products'
  AND table_schema = 'public'
ORDER BY grantee, privilege_type;

-- 5. 测试查询（模拟ANON_KEY）
-- 这个查询会验证ANON_KEY是否可以读取新字段
SELECT
  product_id,
  name,
  social_viral_score,
  arbitrage_score,
  market_validation_score,
  is_super_opportunity,
  is_viral_potential,
  is_arbitrage_opportunity
FROM tiktok_products
LIMIT 5;

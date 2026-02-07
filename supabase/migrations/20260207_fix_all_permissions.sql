-- ============================================
-- TikTok选品系统 v2.1 - 完整权限修复
-- ============================================
-- 目的：修复所有权限问题，确保前端和Edge Function可以正常工作
-- ============================================

-- 1. 授予ANON_KEY和AUTHENTICATED用户表级别的SELECT权限
GRANT SELECT ON tiktok_products TO anon;
GRANT SELECT ON tiktok_products TO authenticated;
GRANT SELECT ON tiktok_products TO service_role;

-- 2. 授予配置表的权限（Edge Function需要读取API密钥）
GRANT SELECT ON tiktok_api_configs TO service_role;
GRANT INSERT ON tiktok_api_configs TO service_role;
GRANT UPDATE ON tiktok_api_configs TO service_role;

-- 3. 授予Edge Function写入权限
GRANT INSERT ON tiktok_products TO service_role;
GRANT UPDATE ON tiktok_products TO service_role;
GRANT DELETE ON tiktok_products TO service_role;

-- 4. 确保RLS已启用
ALTER TABLE tiktok_products ENABLE ROW LEVEL SECURITY;

-- 5. 创建ANON_KEY读取策略（如果不存在）
DROP POLICY IF EXISTS "允许所有人读取商品" ON tiktok_products;
CREATE POLICY "允许所有人读取商品"
ON tiktok_products
FOR SELECT
TO anon, authenticated
USING (true);

-- 6. 创建Service Role写入策略（Edge Function需要）
DROP POLICY IF EXISTS "允许Service Role写入" ON tiktok_products;
CREATE POLICY "允许Service Role写入"
ON tiktok_products
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 7. 验证权限配置
SELECT
  '表权限' as type,
  grantee,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_name = 'tiktok_products'
  AND table_schema = 'public'
UNION ALL
SELECT
  'RLS策略' as type,
  policyname || ' (' || roles || ')' as grantee,
  tablename as table_name,
  cmd as privilege_type
FROM pg_policies
WHERE tablename = 'tiktok_products'
ORDER BY type, grantee;

-- 8. 测试查询（模拟ANON_KEY）
-- 这应该能成功执行
SELECT COUNT(*) as total_products
FROM tiktok_products;

-- 9. 测试新字段查询
SELECT
  COUNT(*) as products_with_scores,
  COUNT(social_viral_score) as with_social_score
FROM tiktok_products;

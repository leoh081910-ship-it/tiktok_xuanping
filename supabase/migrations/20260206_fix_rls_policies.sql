-- 修复 RLS 策略，允许前端访问商品数据
-- 在 Supabase SQL Editor 中执行此脚本

-- 1. 启用 RLS（如果未启用）
ALTER TABLE tiktok_products ENABLE ROW LEVEL SECURITY;

-- 2. 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Allow public access" ON tiktok_products;
DROP POLICY IF EXISTS "Allow authenticated access" ON tiktok_products;
DROP POLICY IF EXISTS "Enable all access for users" ON tiktok_products;

-- 3. 创建新策略：允许任何人读取数据
CREATE POLICY "Allow public access"
ON tiktok_products
FOR SELECT
TO anon, authenticated
USING (true);

-- 4. 验证策略已创建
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
WHERE tablename = 'tiktok_products';

-- 5. 测试查询（应该返回数据）
SELECT COUNT(*) as total_products
FROM tiktok_products;

# 🚀 Shopee爬虫POC - 自动执行命令包

**使用说明**：
1. 复制每个步骤的命令块
2. 在PowerShell或命令行中粘贴执行
3. 每完成一步后告诉我结果

---

## ✅ 步骤1：创建数据库表（约5分钟）

### 方式A: 使用Supabase CLI（推荐）

```bash
# 1. 登录Supabase（会打开浏览器）
npx supabase login

# 2. 设置项目（选择tnvxisodzznbavnlbfjm）
npx supabase projects set --project-ref tnvxisodzznbavnlbfjm

# 3. 执行SQL（从文件读取或直接执行）
npx supabase db execute --file scripts/create-shopee-poc-table.sql
```

### 方式B: SQL Editor（更简单）

**操作步骤**：
1. 访问：https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/sql/new
2. 打开文件：scripts/create-shopee-poc-table.sql
3. 全选并复制（Ctrl+A, Ctrl+C）
4. 粘贴到SQL Editor
5. 点击"Run"按钮
6. 验证：看到绿色成功消息

---

## ✅ 步骤2：部署Edge Function（约10分钟）

### 通过Supabase Dashboard部署（推荐）

**操作步骤**：
1. 访问：https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions
2. 点击"New Function"
3. Function name: `shopee-scraper-poc`
4. Verify URL: https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc
5. 选择语言：TypeScript
6. 粘贴代码（从index.ts复制）
7. 点击"Deploy"

### 通过CLI部署（高级方式）

```bash
# 1. 链接项目（如果未链接）
npx supabase link --project-ref tnvxisodzznbavnlbfjm

# 2. 登录
npx supabase login

# 3. 部署
npx supabase functions deploy shopee-scraper-poc \
  --project-ref tnvxisodzznbavnlbfjm \
  --no-verify-jwt
```

---

## ✅ 步骤3：测试API（约5分钟）

### 测试1: 新加坡手表（SG）

```bash
# Windows PowerShell
Invoke-RestMethod -Uri "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"keyword": "watch", "country": "SG", "limit": 3}'
```

### 测试2: 所有4国（批量）

```bash
# 测试SG
curl -X POST "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -H "Content-Type: application/json" -d "{\"keyword\": \"watch\", \"country\": \"SG\", \"limit\": 3}"

# 测试MY
curl -X POST "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -H "Content-Type: application/json" -d "{\"keyword\": \"dress\", \"country\": \"MY\", \"limit\": 3}"

# 测试TH
curl -X POST "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -H "Content-Type: application/json" -d "{\"keyword\": \"phone\", \"country\": \"TH\", \"limit\": 3}"

# 测试VN
curl -X POST "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -H "Content-Type: application/json" -d "{\"keyword\": \"phone\", \"country\": \"VN\", \"limit\": 3}"
```

---

## ✅ 步骤4：验证结果（约5分钟）

### 4A. 查看Edge Function日志

```bash
# 访问日志页面（需要浏览器）
start https://tnvxisodzznbavnlbfjm.supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions/shopee-scraper-poc/logs
```

### 4B. 查询数据库

```sql
-- 在Supabase SQL Editor执行

-- 查询最新数据
SELECT
  product_id, title, price, currency, sales, rating,
  country, source, crawled_at
FROM shopee_products_poc
ORDER BY crawled_at DESC
LIMIT 10;

-- 统计数据
SELECT
  country,
  COUNT(*) as total,
  COUNT(DISTINCT title) as unique_titles
FROM shopee_products_poc;
```

---

## 📊 预期执行流程

```
现在 → 步骤1：执行SQL创建表（5分钟）
   ↓
然后 → 步骤2：部署Edge Function（10分钟）
   ↓
   然后 → 步骤3：执行curl测试（5分钟）
   ↓
   最后 → 步骤4：验证数据和日志（5分钟）
   ↓
完成 → 总计25分钟，告诉我结果
```

---

## 💡 重要提示

### 成功识别标志

**数据库创建成功**:
- 看到："shopee_products_poc table created successfully"

**Edge Function部署成功**:
- 看到：Function状态变为"Active"（绿色）
- Function URL显示：https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc

**API测试成功**:
- 返回：`{"success": true, "total_found": 10, ...}`
- 不是：`{"success": false, "error": "..."}`

**日志验证成功**:
- 看到6个阶段标识
- 看到："total_saved: 10"（或接近10）
- 没有："保存失败"错误

### 最终成功 = POC验证通过 ✅

---

**准备好了吗？复制命令开始执行吧！我会根据你的反馈给出下一步建议。**

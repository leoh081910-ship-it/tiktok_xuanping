# 🚀 Shopee爬虫POC - 执行指南

**执行时间**: 预计20-30分钟
**当前状态**: 准备开始

---

## 📋 执行清单

### ✅ 已完成
- [x] POC代码已创建
- [x] 部署文档已创建
- [x] SQL脚本已创建

### ⏳ 待执行
- [ ] 步骤1: 创建数据库表
- [ ] 步骤2: 部署Edge Function
- [ ] 步骤3: 测试API调用
- [ ] 步骤4: 验证数据和日志

---

## 🎯 步骤1: 创建数据库表（5分钟）

### 操作方式

**访问**: https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/sql/new

### 执行步骤

1. **复制SQL脚本**
   - 打开文件：`scripts/create-shopee-poc-table.sql`
   - 全选并复制内容（Ctrl+A, Ctrl+C）

2. **粘贴到Supabase SQL Editor**
   - 点击SQL Editor中的"New"按钮
   - 粘贴SQL脚本
   - 点击"Run"按钮（或按Ctrl+Enter）

3. **验证表创建**
   - 应该看到成功消息：`shopee_products_poc table created successfully`
   - 如果有错误，复制错误信息

4. **验证表结构**
   - 在SQL Editor执行：
   ```sql
   SELECT * FROM information_schema.tables WHERE table_name = 'shopee_products_poc';
   ```
   - 应该能看到表结构信息

### 预期结果

```
✅ 成功：表创建成功，所有列和索引已建立
⚠️ 失败：显示错误消息，需要检查SQL语法
```

### 完成确认

- [ ] 看到"table created successfully"
- [ ] information_schema查询显示表已存在
- [ ] 可以继续下一步

---

## 🎯 步骤2: 部署Edge Function（10分钟）

### 方式A: Supabase Dashboard（推荐）

#### 2A-1. 访问Dashboard

**URL**: https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions

#### 2A-2. 创建新Function

1. 点击"New Function"按钮
2. Function name: `shopee-scraper-poc`
3. 选择语言：`TypeScript`
4. 点击"Confirm"

#### 2A-3. 粘贴代码

**操作步骤**:

1. 打开文件：`supabase/functions/shopee-scraper-poc/index.ts`
2. 全选代码（Ctrl+A, Ctrl+C）
3. 粘贴到Supabase Dashboard的代码编辑器
4. 确认代码已完整粘贴（检查文件头和文件尾）

**代码内容**:
```typescript
import { chromium } from 'playwright-extra';
import { createClient } from '@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    const { keyword, country, limit = 10 } = await req.json();

    // ... (完整代码已在index.ts中)
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
```

#### 2A-4. 配置环境变量（如果需要）

**检查**: 是否需要配置Deno环境变量

**可能需要的变量**:
- `SUPABASE_URL`（自动注入）
- `SUPABASE_SERVICE_ROLE_KEY`（自动注入）
- `PLAYWRIGHT_CHROMIUM_PATH`（可能需要）

#### 2A-5. 部署

1. 点击"Deploy"按钮
2. 等待部署完成（约30-60秒）
3. 检查是否显示绿色的"Active"状态
4. 复制Function URL（后续测试需要）

### 预期结果

```
✅ 成功：Function状态变为"Active"，没有错误消息
⚠️ 警告：如果有错误消息，记录并尝试修复
⚠️ 失败：部署失败，检查代码语法或依赖
```

---

## 🎯 步骤3: 测试API调用（5分钟）

### 测试命令

#### 3A. 测试新加坡手表数据

```bash
# Windows PowerShell
Invoke-RestMethod -Uri "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"keyword": "watch", "country": "SG", "limit": 3}'

# Linux/Mac
curl -X POST https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc \
  -H "Content-Type: application/json" \
  -d '{"keyword": "watch", "country": "SG", "limit": 3}'
```

#### 3B. 测试马来西亚数据

```bash
# 测试马来西亚
curl -X POST https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc \
  -H "Content-Type: application/json" \
  -d '{"keyword": "dress", "country": "MY", "limit": 3}'
```

#### 3C. 测试越南数据

```bash
# 测试越南
curl -X POST https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc \
  -H "Content-Type: application/json" \
  -d '{"keyword": "phone", "country": "VN", "limit": 3}'
```

### 预期响应

**成功响应示例**:
```json
{
  "success": true,
  "keyword": "watch",
  "country": "SG",
  "total_found": 10,
  "total_saved": 10,
  "execution_time": 15.23,
  "products": [...],
  "sample_product": {...},
  "database": "shopee_products_poc",
  "source": "shopee_poc"
}
```

**失败响应示例**:
```json
{
  "success": false,
  "error": "Error message",
  "execution_time": 5.12,
  "hints": ["检查日志", "确认Playwright已安装"]
}
```

---

## 🎯 步骤4: 验证数据和日志（5分钟）

### 4A. 验证数据库数据

**SQL查询**（在Supabase SQL Editor中执行）:

```sql
-- 查看最新爬取的数据（按时间倒序）
SELECT
  product_id,
  title,
  price,
  currency,
  sales,
  rating,
  image_url,
  country,
  crawled_at
FROM shopee_products_poc
ORDER BY crawled_at DESC
LIMIT 20;

-- 查看国家分布
SELECT
  country,
  COUNT(*) as total
FROM shopee_products_poc
GROUP BY country;

-- 查看数据质量
SELECT
  COUNT(*) as total,
  COUNT(DISTINCT title) as unique_titles,
  AVG(price) as avg_price
  COUNT(CASE WHEN rating > 0 THEN 1 END) as has_rating
FROM shopee_products_poc;
```

### 4B. 查看日志

**访问**: https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions/shopee-scraper-poc/logs

**日志查看顺序**:
1. 打开Logs页面
2. 选择时间范围（最近1小时）
3. 查看是否有Invocations
4. 点击日志查看详细内容

**关键日志标识**（按顺序）:
```
✅ [阶段1] 启动浏览器成功
✅ [阶段2] 访问搜索页面
✅ [阶段3] 页面加载完成
✅ [阶段4] 商品已加载
✅ [阶段5] 开始爬取商品数据
✅ [阶段6] 成功爬取X个商品
✅ [阶段7] 关闭浏览器
✅ [阶段8] 浏览器已关闭
⚠️  [阶段9] 只保存了Y个商品（保存失败）
✅ [阶段10] 浏览器已关闭
```

### 4C. 验证结果

**成功标准**:
- ✅ 看到6个阶段的日志标识
- ✅ `total_saved > 0`（有数据保存）
- ✅ 数据库查询返回商品数据
- ✅ 字段完整：title, price, currency, sales, rating等

**失败标准**:
- ⚠️ 日志显示"[阶段X]失败"
- ⚠️ `total_saved = 0`（没有数据保存）
- ⚠️ 响应返回error
- ⚠️ Execution time异常短（< 5秒）

---

## 📊 时间估算

```
步骤1（数据库）：  5分钟
步骤2（部署）：   10分钟
步骤3（测试）：   5分钟
步骤4（验证）：   5分钟
----------------------------
总计：         约25分钟
```

---

## 🎯 快速执行总结

### 立即开始（现在）

```
第1步：复制SQL脚本并创建表（5分钟）
第2步：部署Edge Function（10分钟）
第3步：使用curl测试（5分钟）
第4步：验证结果（5分钟）
```

### 执行命令汇总

**PowerShell**:
```powershell
# 测试新加坡手表
Invoke-RestMethod -Uri "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -Method POST -ContentType "application/json" -Body '{"keyword": "watch", "country": "SG", "limit": 3}'

# 测试马来西亚
Invoke-RestMethod -Uri "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -Method POST -ContentType "application/json" -Body '{"keyword": "dress", "country": "MY", "limit": 3}'

# 测试越南
Invoke-RestMethod -Uri "https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc" -Method POST -ContentType "application/json" -Body '{"keyword": "phone", "country": "VN", "limit": 3}'
```

### 完成后告诉我

请告诉我：
1. ✅ 数据库表创建是否成功
2. ✅ Edge Function部署是否成功
3. ✅ 测试API是否返回数据
4. ✅ 日志中是否看到6个阶段的标识
5. ✅ 数据库中是否有数据
6. ✅ 数据质量如何（title, price, sales等字段）

---

**准备好了吗？开始执行吧！** 🚀

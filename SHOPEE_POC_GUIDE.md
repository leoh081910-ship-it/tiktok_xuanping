# Shopee爬虫POC - 部署和使用文档

**POC版本**: 1.0
**创建日期**: 2026-02-11
**目标**: 快速验证Playwright在Edge Function中的可行性

---

## 🎯 POC目标

```
✅ 验证Playwright Extra在Supabase Edge Function中可运行
✅ 爬取Shopee搜索页面商品数据
✅ 提取关键字段：标题、价格、销量、评分、图片等
✅ 存储到Supabase数据库
✅ 测试SG/MY/TH/VN四国数据质量
```

---

## 📋 部署步骤

### 步骤1: 创建数据库表（5分钟）

**SQL脚本** - 在Supabase SQL Editor中执行：

```sql
-- Shopee POC数据表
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

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_shopee_poc_country ON shopee_products_poc(country);
CREATE INDEX IF NOT EXISTS idx_shopee_poc_title ON shopee_products_poc(title);
CREATE INDEX IF NOT EXISTS idx_shopee_poc_crawled_at ON shopee_products_poc(crawled_at);
```

**验证**:
```sql
-- 检查表是否创建
SELECT * FROM information_schema.tables WHERE table_name = 'shopee_products_poc';
```

---

### 步骤2: 部署Edge Function（5分钟）

#### 2.1 上传代码

**方式A: Supabase Dashboard**（推荐）
1. 访问 https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions
2. 点击"New Function"
3. Function name: `shopee-scraper-poc`
4. 选择语言: TypeScript
5. 粘贴代码内容
6. 点击"Deploy"

**方式B: CLI部署**
```bash
# 安装Supabase CLI
npm install -g supabase

# 登录
supabase login

# 部署
supabase functions deploy shopee-scraper-poc \
  --project-ref tnvxisodzznbavnlbfjm
```

---

### 步骤3: 本地测试（5分钟）

**测试命令**:
```bash
# 方式1: 使用curl测试
curl -X POST https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc \
  -H "Content-Type: application/json" \
  -d '{"keyword": "watch", "country": "SG", "limit": 3}'

# 方式2: 使用Supabase日志
# 访问 https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions/shopee-scraper-poc
# 点击"Logs"查看执行日志
```

---

### 步骤4: 验证数据（5分钟）

**验证SQL**:
```sql
-- 检查爬取的数据
SELECT * FROM shopee_products_poc
ORDER BY crawled_at DESC
LIMIT 10;
```

---

## 📊 预期结果

### 成功标准

```
✅ Edge Function部署成功（HTTP 200）
✅ Playwright正常启动（日志显示"✅ 浏览器启动成功"）
✅ 成功爬取到商品数据（日志显示"找到X个商品"）
✅ 数据成功保存到数据库（savedCount > 0）
✅ 可以在Supabase查询到数据
```

### 失败情况处理

```
❌ Edge Function部署失败
   → 检查Supabase配置
   → 查看部署错误日志

❌ Playwright启动失败
   → 可能是内存限制（Edge Function限制）
   → 尝试使用更轻量的配置（--disable-dev-shm-usage等）

❌ 找不到商品元素
   → Shopee页面结构已变化
   → 检查选择器'.shopee-search-item-result'
   → 使用浏览器检查页面结构

❌ 数据保存失败
   → 检查Supabase数据库连接
   → 查看权限错误
```

---

## 🔧 调试和监控

### 查看日志

```bash
# 实时日志（推荐）
curl https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc?limit=10

# 或使用Supabase Dashboard
# 访问：https://supabase.com/dashboard/project/tnvxisodzznbavnlbfjm/functions/shopee-scraper-poc/logs
```

### 关键日志标识

```
✅ [阶段1] 启动浏览器成功
✅ [阶段2] 页面加载完成
✅ [阶段3] 商品已加载
✅ [阶段4] 成功爬取X个商品
⚠️  [阶段5] 只保存了Y个商品（保存失败）
✅ [阶段6] 浏览器已关闭
```

---

## 🎯 POC后续行动

### 如果POC成功（爬取到数据）

```
✅ 数据质量评估
   - 检查价格是否合理
   - 验证销量数据是否可解析
   - 评估图片URL是否有效

✅ 性能评估
   - 记录爬取耗时
   - 评估是否满足实时需求

✅ 下一步
   - 集成到v3.1的评分模型
   - 实现数据更新机制
   - 开发完整版Shopee爬虫
```

### 如果POC失败（技术限制）

```
✅ 方案A: 优化配置
   - 减少浏览器启动参数
   - 降低并发数
   - 优化等待超时

✅ 方案B: 替代方案
   - 考虑使用Puppeteer替代Playwright
   - 使用更轻量的HTTP客户端 + Cheerio

✅ 方案C: 数据推断
   - 仅基于Google Shopping数据推断Shopee表现
   - 不爬取Shopee，用已有数据做推断
```

---

## 💡 成本估算

### Supabase Edge Function

**免费层**:
- 125k小时/月
- 每次函数调用最多3秒（实际2-3秒）
- 可以运行约40,000次/月

**POC使用量**:
- 每次爬取约10-20秒（包括浏览器启动和关闭）
- 假设成功爬取1000次/月
- 使用量: 1000 × 20秒 = 20,000秒 ≈ 5.5小时/月

**结论**: ✅ 完全在免费额度内

---

## 📝 技术要点

### Playwright配置要点

```typescript
// 已在代码中配置的关键参数
headless: true,              // 无头模式
disable-blink-features: true,  // 禁用大部分自动化功能
no-sandbox: true,             // 禁用沙箱（Edge Function必需）
disable-setuid-sandbox: true,   // 禁用UID沙箱
```

### 页面选择器

```css
/* 当前使用的CSS选择器 */
.shopee-search-item-result  /* 商品列表容器 */
.title                             /* 商品标题 */
.price                             /* 价格 */
.sold-count                        /* 销量 */
.star-icon-wrapper + .rating-average  /* 评分 */
.cover                             /* 图片 */
```

### 关键超时设置

```typescript
// 页面加载超时
waitUntil: 'networkidle',  // 等待网络空闲
timeout: 30000,           // 30秒最大等待

// 页面元素加载
waitForSelector: '.shopee-search-item-result',
timeout: 15000           // 15秒

// 整体超时
setTimeout(() => controller.abort(), 25000)  // 25秒硬性超时
```

---

## 🚀 快速开始指南

### 1. 创建数据库表（5分钟）

复制上面的SQL脚本到Supabase SQL Editor执行

### 2. 部署Edge Function（5分钟）

使用Supabase Dashboard部署`shopee-scraper-poc`函数

### 3. 测试（5分钟）

使用curl测试API调用：
```bash
curl -X POST https://tnvxisodzznbavnlbfjm.supabase.co/functions/v1/shopee-scraper-poc \
  -H "Content-Type: application/json" \
  -d '{"keyword": "watch", "country": "SG", "limit": 3}'
```

### 4. 查看结果（5分钟）

访问Supabase Dashboard检查日志和数据库

---

**POC总时间**: 约20-30分钟
**预期结果**: 验证Playwright在Edge Function中的可行性

# TikTok 东南亚选品系统 v3.1

> **17,084 条真实商品数据** • **8维度智能评分** • **4个东南亚市场**

[![Vite](https://img.shields.io/badge/Vite-7.3.1-646CFF?logo=vite)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-19.3.0-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase)](https://supabase.com/)

---

## 🎯 项目简介

TikTok 东南亚选品系统是一款专注于时尚配件类目的智能选品工具，覆盖 **越南、泰国、马来西亚、新加坡** 四个东南亚市场。系统基于 **17,084 条真实 TikTok 榜单数据**，提供 **8 维度加权评分模型**，帮助卖家快速识别高潜力商品机会。

### 核心特性

- 📊 **真实数据驱动** - 17,084 条真实商品数据（231 个 Excel 文件转换）
- 🧠 **智能评分系统** - 8维度加权评分，快速识别高潜力商品
- 🌏 **多国家覆盖** - SG、MY、TH、VN 四个市场一站式分析
- 💰 **多货币支持** - 自动转换 SGD/MYR/THB/VND → CNY
- 🎯 **机会识别** - 5级推荐等级 + 5种机会标志
- 📈 **榜单数据** - GMV、点击量、CTR、排名等真实指标

### 技术栈

**前端**: React 19 + Vite + TypeScript + Tailwind CSS + shadcn/ui
**后端**: Supabase (PostgreSQL + Edge Functions)
**数据处理**: Python (openpyxl + pandas)

---

## 🚀 快速开始

### 安装依赖

```bash
pnpm install
```

### 启动开发服务器

```bash
pnpm dev
```

访问 http://localhost:8080

### 构建生产版本

```bash
pnpm build
pnpm preview
```

---

## 📊 数据规模

| 数据集 | 数量 | 来源 |
|--------|------|------|
| **商品机会数据** | 10,684 条 | TikTok 商品机会 |
| **榜单数据** | 6,400 条 | TikTok Shop 榜单 (Seller 17-24) |
| **总计** | **17,084 条** | **231 个 Excel 文件** |

### 国家分布

| 国家 | 商品机会 | 榜单数据 | 总计 |
|------|----------|----------|------|
| 🇸🇬 新加坡 (SG) | 1,563 | 1,600 | 3,163 |
| 🇲🇾 马来西亚 (MY) | 5,556 | 1,600 | 7,156 |
| 🇹🇭 泰国 (TH) | 1,554 | 1,600 | 3,154 |
| 🇻🇳 越南 (VN) | 2,011 | 1,600 | 3,611 |

---

## 🎯 核心功能

### 1. 智能推荐系统

**路由**: `/v3.1/recommendations`

**功能**:
- 8维度智能评分（榜单热度 25%、竞争机会 20%、市场验证 15% 等）
- 5级推荐等级（超级机会⭐⭐⭐ / 强烈推荐⭐⭐ / 推荐⭐ / 观察👁️ / 不推荐❌）
- 5种机会标志（爆款潜力 / 套利机会 / 蓝海市场 / 快速增长 / 超级机会）
- 按国家、等级、标志筛选
- 实时评分计算

### 2. 数据采集系统

**路由**: `/v3.1/collection`

**功能**:
- EchoTik API 数据采集
- FastMoss 网页爬虫
- TikTok Shop 官方数据
- 采集任务管理与进度追踪

### 3. 市场洞察

**路由**: `/market-insights`

**功能**:
- Google Trends 趋势图
- 类目热度分析
- 区域分布对比
- 相关搜索词挖掘

### 4. 标题优化器

**路由**: `/title-optimizer`

**功能**:
- 五国语言 SEO 优化
- 关键词建议
- 标题评分
- 批量优化

---

## 🧮 8维度评分模型

| 维度 | 权重 | 数据来源 | 说明 |
|------|------|----------|------|
| **榜单热度** | 25% | GMV、点击、CTR、排名 | 基于 TikTok 榜单真实数据 |
| **竞争机会** | 20% | 同类产品数量 | 越少机会越大（蓝海） |
| **市场验证** | 15% | 销量、增长率 | 高销量 + 高增长 |
| **价差套利** | 15% | 利润率、折扣 | 高利润率适合套利 |
| **增长趋势** | 10% | 增长率、趋势 | 持续上升优先 |
| **图片质量** | 8% | 图片数量 | 多图展示增加转化 |
| **类目适配** | 5% | 类目匹配 | 匹配热门类目 |
| **关键词潜力** | 2% | 营销标签 | 标签丰富增加曝光 |

**详细评分规则**: 查看 [FEATURES_v3.1.md](./FEATURES_v3.1.md)

---

## 🏅 推荐等级

| 等级 | 得分 | 徽章 | 说明 |
|------|------|------|------|
| **超级机会** | ≥ 80 | ⭐⭐⭐ | 榜单前列 + 蓝海 + 爆款潜力 |
| **强烈推荐** | 70-79 | ⭐⭐ | 多项指标优秀 |
| **推荐** | 60-69 | ⭐ | 符合基础选品标准 |
| **观察** | 50-59 | 👁️ | 可关注，需进一步分析 |
| **不推荐** | < 50 | ❌ | 不符合选品标准 |

---

## 🎖️ 机会标志

- 🌟 **超级机会**: 综合得分 ≥ 80
- 🔥 **爆款潜力**: 榜单热度 ≥ 70 且 市场验证 ≥ 70
- 💰 **套利机会**: 价差套利得分 ≥ 70
- 🌊 **蓝海市场**: 同类产品 ≤ 50 个
- 📈 **快速增长**: 增长率 ≥ 30%

---

## 💰 货币转换

系统自动将所有货币转换为人民币（CNY）：

| 货币 | 符号 | 汇率 | 示例 |
|------|------|------|------|
| 新加坡元 | SGD | × 5.35 | S$100 → ¥535 |
| 马来西亚林吉特 | MYR | × 1.54 | RM100 → ¥154 |
| 泰铢 | THB | × 0.20 | ฿1,000 → ¥200 |
| 越南盾 | VND | × 0.00029 | 97,240,000₫ → ¥28,199 |

---

## 📁 项目结构

```
tiktok_xuanping/
├── src/
│   ├── components/
│   │   ├── v3.1/                 # v3.1 UI 组件
│   │   │   ├── ComprehensiveScoreCard.tsx  # 综合评分卡片
│   │   │   ├── DimensionScoreBar.tsx       # 维度评分条
│   │   │   └── CollectionControlPanel.tsx  # 采集控制面板
│   │   └── ui/                   # shadcn/ui 组件
│   ├── pages/
│   │   ├── V31Recommendations.tsx  # 推荐页面
│   │   ├── V31DataCollection.tsx   # 数据采集页面
│   │   └── MarketInsights.tsx      # 市场洞察页面
│   ├── utils/
│   │   └── localDataScoring.ts     # 8维度评分引擎
│   ├── data/
│   │   ├── excel_import/          # JSON 数据文件
│   │   │   ├── product_opportunity_*.json
│   │   │   └── ranking_data_*.json
│   │   └── realDataImporter.ts    # 数据导入器
│   └── lib/
│       └── types.ts               # TypeScript 类型定义
├── scripts/
│   ├── convert_excel_to_json.py   # Excel → JSON 转换器
│   └── analyze_data.py            # 数据源分析
├── supabase/
│   └── functions/                 # Edge Functions
├── docs/
│   ├── FEATURES_v3.1.md           # 完整功能说明
│   ├── QUICK_REFERENCE_v3.1.md    # 快速参考
│   ├── v3.1-test-results.md       # 测试结果
│   └── v3.1-real-data-integration.md  # 数据集成文档
└── public/                        # 静态资源
```

---

## 🔧 开发命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 预览生产版本
pnpm preview

# 类型检查
pnpm type-check

# 代码检查
pnpm lint
```

### 数据转换

```bash
# Excel → JSON 转换
python scripts/convert_excel_to_json.py

# 数据源分析
python scripts/analyze_data.py
```

### Supabase

```bash
# 列出 Edge Functions
npx supabase functions list

# 部署所有 Functions
npx supabase functions deploy --no-verify-jwt

# 部署单个 Function
npx supabase functions deploy v31-scoring-engine --no-verify-jwt
```

---

## 📚 文档

- [完整功能说明](./FEATURES_v3.1.md) - 详细的系统功能文档
- [快速参考](./QUICK_REFERENCE_v3.1.md) - 快速查阅常用信息
- [v3.1 测试结果](./docs/v3.1-test-results.md) - 集成测试报告
- [真实数据集成](./docs/v3.1-real-data-integration.md) - 数据转换流程
- [部署指南](./docs/VERCEL_DEPLOY_GUIDE.md) - 生产部署说明

---

## 🌐 部署

### 生产环境

**Vercel**: https://tiktok-xuanping.vercel.app

**Supabase**: https://cqsqedvhhnyhwxakujyf.supabase.co

### 环境变量

```env
VITE_SUPABASE_URL=https://cqsqedvhhnyhwxakujyf.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

---

## 🎨 类目配置

### 6大时尚配件类目

| 类目 | 子类目示例 | 市场规模 | 增长率 |
|------|-----------|---------|--------|
| **发饰头饰** | 发夹、发圈、鲨鱼夹、头箍 | $850M | +68% |
| **平价饰品** | 项链、耳环、手链、戒指 | $1.5B | +62% |
| **时尚手表** | 电子表、石英表、智能表 | $2.2B | +48% |
| **时尚眼镜** | 太阳镜、墨镜、偏光镜 | $1.2B | +58% |
| **假发发片** | 长发、短发、发片、造型假发 | $980M | +75% |
| **服装配件** | 围巾、手套、帽子、腰带、口罩 | $1.35B | +52% |

---

## 🌏 目标市场

- 🇻🇳 **越南** (Vietnam) - 3,611 条商品
- 🇹🇭 **泰国** (Thailand) - 3,154 条商品
- 🇲🇾 **马来西亚** (Malaysia) - 7,156 条商品
- 🇸🇬 **新加坡** (Singapore) - 3,163 条商品

---

## 🤝 贡献

欢迎提交问题和改进建议！

**GitHub**: https://github.com/leoh081910-ship-it/tiktok_xuanping

---

## 📄 许可证

本项目为内部测试使用。

---

## 📝 更新日志

### v3.1.0 (2026-02-13) - 价格提取修复

- ✅ 修复越南盾（₫）价格提取失败问题
- ✅ 完整支持 SGD/MYR/THB/VND 四种货币
- ✅ 6,400 条榜单数据 100% 完整

### v3.1.0 (2026-02-12) - 真实数据集成

- ✅ 17,084 条真实商品数据集成
- ✅ 8维度本地评分引擎
- ✅ 商品图片展示（17,084 张）
- ✅ 榜单数据字段（GMV、点击、CTR、排名）

### v3.0.0 (2026-02-08) - 评分模型优化

- ✅ 从 3 维度升级到 8 维度评分
- ✅ 基于真实榜单数据的评分算法
- ✅ 新增机会标志系统

### v2.1.0 (2026-02-08) - 基础功能完成

- ✅ 6 大时尚配件类目配置
- ✅ 4 个东南亚国家支持
- ✅ Supabase 集成
- ✅ 部署到生产环境

---

**维护者**: leo (leoh081910-ship-it)
**最后更新**: 2026-02-13
**版本**: v3.1.0

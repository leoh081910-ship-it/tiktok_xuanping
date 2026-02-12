-- TikTok选品系统 v3.1 数据库迁移
-- 创建8维度特征矩阵和相关表

-- ============================================================================
-- v3.1 商品特征矩阵表
-- ============================================================================
CREATE TABLE IF NOT EXISTS v3.1_product_features (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  country TEXT NOT NULL CHECK (country IN ('SG', 'MY', 'TH', 'VN')),
  collected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- 维度1: 社交爆火特征
  social_viral_features JSONB DEFAULT '{}'::jsonb,
  -- social_viral_features 结构:
  -- {
  --   "tiktok_heat_index": 0-100,
  --   "hashtag_engagement": 0-100,
  --   "content_trend_score": 0-100,
  --   "keyword_match_score": 0-100
  -- }

  -- 维度2: 价差套利特征
  arbitrage_features JSONB DEFAULT '{}'::jsonb,
  -- arbitrage_features 结构:
  -- {
  --   "profit_margin": 0-50 (%),
  --   "price_gap": 0-100,
  --   "price_reasonable_score": 0-100,
  --   "logistics_cost_ratio": 0-50 (%)
  -- }

  -- 维度3: 市场验证特征
  market_validation_features JSONB DEFAULT '{}'::jsonb,
  -- market_validation_features 结构:
  -- {
  --   "shopee_sales": 0-10000,
  --   "user_rating": 0-5,
  --   "review_count": 0-1000,
  --   "conversion_rate": 0-10 (%)
  -- }

  -- 维度4: 图片匹配特征
  image_matching_features JSONB DEFAULT '{}'::jsonb,
  -- image_matching_features 结构:
  -- {
  --   "clip_embedding": [512维向量],
  --   "avg_clip_similarity": 0-1,
  --   "top5_similar_products": ["id1", "id2", ...],
  --   "image_quality_score": 0-100
  -- }

  -- 维度5: 榜单热度特征
  ranking_hot_features JSONB DEFAULT '{}'::jsonb,
  -- ranking_hot_features 结构:
  -- {
  --   "ranking_count": 0-4,
  --   "ranking_gmv": 0-100000,
  --   "ranking_ctr": 0-10 (%),
  --   "ranking_position": 1-100
  -- }

  -- 维度6: 关键词趋势特征
  keyword_trend_features JSONB DEFAULT '{}'::jsonb,
  -- keyword_trend_features 结构:
  -- {
  --   "keyword_search_volume": 0-100000,
  --   "search_growth_rate": -1 to 1,
  --   "gap_index": 0-1000,
  --   "competing_products": 0-100
  -- }

  -- 维度7: 排名趋势特征
  rank_trend_features JSONB DEFAULT '{}'::jsonb,
  -- rank_trend_features 结构:
  -- {
  --   "rank_change": -100 to 100,
  --   "rank_change_rate": -1 to 1,
  --   "is_potential_dark_horse": boolean,
  --   "trend_direction": "rising" | "stable" | "declining"
  -- }

  -- 维度8: 内容偏好特征
  content_preference_features JSONB DEFAULT '{}'::jsonb,
  -- content_preference_features 结构:
  -- {
  --   "content_preference": "video_driven" | "mall_driven" | "balanced",
  --   "content_gap_flag": boolean,
  --   "video_value_score": 0-100,
  --   "conversion_efficiency": 0-1
  -- }

  -- 创建时间和更新时间
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_v31_features_country ON v3.1_product_features(country);
CREATE INDEX IF NOT EXISTS idx_v31_features_collected_at ON v3.1_product_features(collected_at DESC);
CREATE INDEX IF NOT EXISTS idx_v31_features_created_at ON v3.1_product_features(created_at DESC);

-- 添加注释
COMMENT ON TABLE v3.1_product_features IS 'v3.1商品特征矩阵 - 8维度特征';
COMMENT ON COLUMN v3.1_product_features.social_viral_features IS '维度1: 社交爆火特征 (TikTok热度、标签参与度、内容趋势、关键词匹配)';
COMMENT ON COLUMN v3.1_product_features.arbitrage_features IS '维度2: 价差套利特征 (利润率、价差、价格合理性、物流成本)';
COMMENT ON COLUMN v3.1_product_features.market_validation_features IS '维度3: 市场验证特征 (销量、评分、评价、转化率)';
COMMENT ON COLUMN v3.1_product_features.image_matching_features IS '维度4: 图片匹配特征 (CLIP embedding、相似度、质量)';
COMMENT ON COLUMN v3.1_product_features.ranking_hot_features IS '维度5: 榜单热度特征 (榜单次数、GMV、CTR、排名)';
COMMENT ON COLUMN v3.1_product_features.keyword_trend_features IS '维度6: 关键词趋势特征 (搜索量、增长率、Gap指数)';
COMMENT ON COLUMN v3.1_product_features.rank_trend_features IS '维度7: 排名趋势特征 (排名变化、黑马标志)';
COMMENT ON COLUMN v3.1_product_features.content_preference_features IS '维度8: 内容偏好特征 (内容类型、内容缺口、视频价值)';

-- ============================================================================
-- v3.1 综合评分表
-- ============================================================================
CREATE TABLE IF NOT EXISTS v3.1_comprehensive_scores (
  id TEXT PRIMARY KEY GENERATED ALWAYS AS (product_id) STORED,
  product_id TEXT NOT NULL,
  country TEXT NOT NULL CHECK (country IN ('SG', 'MY', 'TH', 'VN')),

  -- 8个维度得分 (归一化到0-100)
  social_viral_score DECIMAL(5,2) DEFAULT 0,
  arbitrage_score DECIMAL(5,2) DEFAULT 0,
  market_validation_score DECIMAL(5,2) DEFAULT 0,
  image_matching_score DECIMAL(5,2) DEFAULT 0,
  ranking_hot_score DECIMAL(5,2) DEFAULT 0,
  keyword_trend_score DECIMAL(5,2) DEFAULT 0,
  rank_trend_score DECIMAL(5,2) DEFAULT 0,
  content_preference_score DECIMAL(5,2) DEFAULT 0,

  -- 综合得分 (加权求和)
  comprehensive_score DECIMAL(5,2) DEFAULT 0,

  -- 推荐等级
  recommendation_level TEXT CHECK (recommendation_level IN (
    'super_opportunity',
    'strong_recommend',
    'recommend',
    'watch',
    'not_recommend'
  )),

  -- 趋势标签
  trend_tags JSONB DEFAULT '[]'::jsonb,

  -- 利润分析
  profit_analysis JSONB DEFAULT '{}'::jsonb,

  -- 时间戳
  calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- 外键约束
  FOREIGN KEY (product_id) REFERENCES v3.1_product_features(id) ON DELETE CASCADE
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_v31_scores_product_id ON v3.1_comprehensive_scores(product_id);
CREATE INDEX IF NOT EXISTS idx_v31_scores_country ON v3.1_comprehensive_scores(country);
CREATE INDEX IF NOT EXISTS idx_v31_scores_comprehensive ON v3.1_comprehensive_scores(comprehensive_score DESC);
CREATE INDEX IF NOT EXISTS idx_v31_scores_recommendation ON v3.1_comprehensive_scores(recommendation_level);
CREATE INDEX IF NOT EXISTS idx_v31_scores_calculated_at ON v3.1_comprehensive_scores(calculated_at DESC);

-- 添加注释
COMMENT ON TABLE v3.1_comprehensive_scores IS 'v3.1综合评分 - 8维度加权求和';
COMMENT ON COLUMN v3.1_comprehensive_scores.comprehensive_score IS '综合得分 (0-100), 加权求和';
COMMENT ON COLUMN v3.1_comprehensive_scores.recommendation_level IS '推荐等级: super_opportunity(⭐⭐⭐) | strong_recommend(⭐⭐) | recommend(⭐) | watch(👁️) | not_recommend(❌)';

-- ============================================================================
-- v3.1 数据采集任务表
-- ============================================================================
CREATE TABLE IF NOT EXISTS v3.1_collection_tasks (
  id BIGSERIAL PRIMARY KEY,
  task_id TEXT UNIQUE NOT NULL,
  status TEXT CHECK (status IN ('pending', 'running', 'completed', 'failed')) DEFAULT 'pending',
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),

  -- 请求参数
  request_params JSONB DEFAULT '{}'::jsonb,

  -- 采集结果
  result JSONB,

  -- 错误信息
  error TEXT,

  -- 时间戳
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_v31_tasks_task_id ON v3.1_collection_tasks(task_id);
CREATE INDEX IF NOT EXISTS idx_v31_tasks_status ON v3.1_collection_tasks(status);
CREATE INDEX IF NOT EXISTS idx_v31_tasks_created_at ON v3.1_collection_tasks(created_at DESC);

-- 添加注释
COMMENT ON TABLE v3.1_collection_tasks IS 'v3.1数据采集任务表';
COMMENT ON COLUMN v3.1_collection_tasks.status IS '任务状态: pending | running | completed | failed';
COMMENT ON COLUMN v3.1_collection_tasks.progress IS '采集进度 (0-100%)';

-- ============================================================================
-- 触发器: 自动更新 updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_v3_1_product_features_updated_at
  BEFORE UPDATE ON v3.1_product_features
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_v3_1_collection_tasks_updated_at
  BEFORE UPDATE ON v3.1_collection_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 启用行级安全性 (RLS)
-- ============================================================================
ALTER TABLE v3.1_product_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE v3.1_comprehensive_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE v3.1_collection_tasks ENABLE ROW LEVEL SECURITY;

-- 允许所有读取（开发环境）
CREATE POLICY "Allow all read access on v3.1_product_features"
  ON v3.1_product_features FOR SELECT
  USING (true);

CREATE POLICY "Allow all read access on v3.1_comprehensive_scores"
  ON v3.1_comprehensive_scores FOR SELECT
  USING (true);

CREATE POLICY "Allow all read access on v3.1_collection_tasks"
  ON v3.1_collection_tasks FOR SELECT
  USING (true);

-- 允许服务端写入
CREATE POLICY "Allow service insert on v3.1_product_features"
  ON v3.1_product_features FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow service insert on v3.1_comprehensive_scores"
  ON v3.1_comprehensive_scores FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow service insert on v3.1_collection_tasks"
  ON v3.1_collection_tasks FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow service update on v3.1_product_features"
  ON v3.1_product_features FOR UPDATE
  USING (true);

CREATE POLICY "Allow service update on v3.1_comprehensive_scores"
  ON v3.1_comprehensive_scores FOR UPDATE
  USING (true);

CREATE POLICY "Allow service update on v3.1_collection_tasks"
  ON v3.1_collection_tasks FOR UPDATE
  USING (true);

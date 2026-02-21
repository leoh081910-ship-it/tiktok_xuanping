-- Migration: 创建黑马识别函数
-- Created: 2026-02-23
-- Author: Claude
-- Description: 黑马产品识别和置信度计算

-- 黑马识别结果类型
CREATE TYPE dark_horse_result AS (
    is_dark_horse BOOLEAN,
    confidence DECIMAL(5,2),
    reasons TEXT[],
    score DECIMAL(5,2)
);

-- 函数：检测黑马产品
CREATE OR REPLACE FUNCTION detect_dark_horse(
    p_current_rank INTEGER,
    p_reference_rank INTEGER,
    p_current_sales BIGINT,
    p_reference_sales BIGINT,
    p_opportunity_score DECIMAL(5,2),
    p_is_new BOOLEAN DEFAULT FALSE,
    p_min_growth_rate DECIMAL(5,2) DEFAULT 50,
    p_min_rank_change INTEGER DEFAULT 10,
    p_min_opportunity_score DECIMAL(5,2) DEFAULT 70
)
RETURNS dark_horse_result AS $$
DECLARE
    v_result dark_horse_result;
    v_growth_rate DECIMAL(10,2);
    v_rank_change INTEGER;
    v_reasons TEXT[] := ARRAY[]::TEXT[];
    v_score DECIMAL(5,2) := 0;
    v_conditions_met INTEGER := 0;
    v_total_conditions INTEGER := 5;
BEGIN
    -- 初始化结果
    v_result.is_dark_horse := FALSE;
    v_result.confidence := 0;
    v_result.reasons := ARRAY[]::TEXT[];
    v_result.score := 0;

    -- 新品特殊处理
    IF p_is_new THEN
        -- 新品上榜即有可能是黑马
        IF p_current_rank <= 50 AND p_opportunity_score >= p_min_opportunity_score THEN
            v_result.is_dark_horse := TRUE;
            v_result.confidence := LEAST(60 + (p_opportunity_score - p_min_opportunity_score), 95);
            v_result.reasons := ARRAY['新品上榜', format('机会分数 %.1f', p_opportunity_score)];
            v_result.score := p_opportunity_score;
            RETURN v_result;
        END IF;
        RETURN v_result;
    END IF;

    -- 需要参考期数据
    IF p_reference_rank IS NULL OR p_reference_sales IS NULL OR p_reference_sales = 0 THEN
        RETURN v_result;
    END IF;

    -- 计算增长率
    v_growth_rate := ((p_current_sales - p_reference_sales)::numeric / p_reference_sales * 100);
    v_rank_change := p_reference_rank - p_current_rank;

    -- 条件1：销量增长率达标
    IF v_growth_rate >= p_min_growth_rate THEN
        v_conditions_met := v_conditions_met + 1;
        v_score := v_score + 25;
        v_reasons := array_append(v_reasons, format('销量增长 %.1f%%', v_growth_rate));
    END IF;

    -- 条件2：排名上升达标
    IF v_rank_change >= p_min_rank_change THEN
        v_conditions_met := v_conditions_met + 1;
        v_score := v_score + 25;
        v_reasons := array_append(v_reasons, format('排名上升 %s 位', v_rank_change));
    END IF;

    -- 条件3：机会分数达标
    IF p_opportunity_score >= p_min_opportunity_score THEN
        v_conditions_met := v_conditions_met + 1;
        v_score := v_score + 20;
        v_reasons := array_append(v_reasons, format('机会分数 %.1f', p_opportunity_score));
    END IF;

    -- 条件4：参考期曾上榜但非头部（#11-#100）
    IF p_reference_rank BETWEEN 11 AND 100 THEN
        v_conditions_met := v_conditions_met + 1;
        v_score := v_score + 15;
        v_reasons := array_append(v_reasons, format('参考期排名 #%s（潜力区间）', p_reference_rank));
    END IF;

    -- 条件5：本期进入头部（前50）
    IF p_current_rank <= 50 THEN
        v_conditions_met := v_conditions_met + 1;
        v_score := v_score + 15;
        v_reasons := array_append(v_reasons, format('本期排名 #%s（头部区间）', p_current_rank));
    END IF;

    -- 判断是否为黑马（满足3项及以上）
    IF v_conditions_met >= 3 THEN
        v_result.is_dark_horse := TRUE;
        -- 置信度计算：基础60% + 每项10% + 额外条件奖励
        v_result.confidence := LEAST(
            60 + (v_conditions_met - 3) * 10 + (v_score - 60) / 4,
            100
        );
        v_result.reasons := v_reasons;
        v_result.score := v_score;
    END IF;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION detect_dark_horse IS
'检测黑马产品：基于增长率、排名变化、机会分数等指标';

-- 函数：批量检测黑马产品
CREATE OR REPLACE FUNCTION detect_dark_horses_in_period(
    p_period_id UUID,
    p_reference_period_id UUID DEFAULT NULL,
    p_limit INTEGER DEFAULT 100
)
RETURNS TABLE (
    product_id UUID,
    external_product_id VARCHAR(100),
    title VARCHAR(500),
    current_rank INTEGER,
    reference_rank INTEGER,
    is_dark_horse BOOLEAN,
    confidence DECIMAL(5,2),
    reasons TEXT[],
    score DECIMAL(5,2)
) AS $$
BEGIN
    RETURN QUERY
    WITH reference_data AS (
        SELECT
            pp.product_id,
            pp.rank_total,
            pp.sales
        FROM period_products pp
        WHERE pp.period_id = COALESCE(p_reference_period_id, (
            -- 自动查找最近的前一周期
            SELECT id FROM periods
            WHERE period_date < (SELECT period_date FROM periods WHERE id = p_period_id)
            ORDER BY period_date DESC
            LIMIT 1
        ))
    )
    SELECT
        p.id as product_id,
        p.product_id as external_product_id,
        p.title,
        pp.rank_total as current_rank,
        rd.rank_total as reference_rank,
        (detect_dark_horse(
            pp.rank_total,
            rd.rank_total,
            pp.sales,
            rd.sales,
            pp.score_growth_potential,
            rd.product_id IS NULL
        )).is_dark_horse,
        (detect_dark_horse(
            pp.rank_total,
            rd.rank_total,
            pp.sales,
            rd.sales,
            pp.score_growth_potential,
            rd.product_id IS NULL
        )).confidence,
        (detect_dark_horse(
            pp.rank_total,
            rd.rank_total,
            pp.sales,
            rd.sales,
            pp.score_growth_potential,
            rd.product_id IS NULL
        )).reasons,
        (detect_dark_horse(
            pp.rank_total,
            rd.rank_total,
            pp.sales,
            rd.sales,
            pp.score_growth_potential,
            rd.product_id IS NULL
        )).score
    FROM period_products pp
    JOIN products p ON pp.product_id = p.id
    LEFT JOIN reference_data rd ON pp.product_id = rd.product_id
    WHERE pp.period_id = p_period_id
      AND (detect_dark_horse(
          pp.rank_total,
          rd.rank_total,
          pp.sales,
          rd.sales,
          pp.score_growth_potential,
          rd.product_id IS NULL
      )).is_dark_horse = TRUE
    ORDER BY (detect_dark_horse(
        pp.rank_total,
        rd.rank_total,
        pp.sales,
        rd.sales,
        pp.score_growth_potential,
        rd.product_id IS NULL
    )).confidence DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION detect_dark_horses_in_period IS
'批量检测指定周期内的黑马产品';

-- 函数：更新黑马标记
CREATE OR REPLACE FUNCTION update_dark_horse_flags(
    p_period_id UUID,
    p_reference_period_id UUID DEFAULT NULL
)
RETURNS TABLE (
    updated_count INTEGER,
    dark_horse_count INTEGER
) AS $$
DECLARE
    v_updated INTEGER := 0;
    v_dark_horses INTEGER := 0;
BEGIN
    -- 先清除旧标记
    UPDATE period_products
    SET is_dark_horse = FALSE
    WHERE period_id = p_period_id;

    -- 重新计算并更新
    WITH reference_data AS (
        SELECT
            pp.product_id,
            pp.rank_total,
            pp.sales
        FROM period_products pp
        WHERE pp.period_id = COALESCE(p_reference_period_id, (
            SELECT id FROM periods
            WHERE period_date < (SELECT period_date FROM periods WHERE id = p_period_id)
            ORDER BY period_date DESC
            LIMIT 1
        ))
    ),
    dark_horse_detection AS (
        SELECT
            pp.id as pp_id,
            (detect_dark_horse(
                pp.rank_total,
                rd.rank_total,
                pp.sales,
                rd.sales,
                pp.score_growth_potential,
                rd.product_id IS NULL
            )) as dh_result
        FROM period_products pp
        LEFT JOIN reference_data rd ON pp.product_id = rd.product_id
        WHERE pp.period_id = p_period_id
    )
    UPDATE period_products pp
    SET is_dark_horse = dh.dh_result.is_dark_horse
    FROM dark_horse_detection dh
    WHERE pp.id = dh.pp_id
      AND dh.dh_result.is_dark_horse = TRUE;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    v_dark_horses := v_updated;

    RETURN QUERY SELECT v_updated, v_dark_horses;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION update_dark_horse_flags IS
'更新指定周期的黑马标记';

-- 验证示例
-- SELECT * FROM detect_dark_horse(15, 45, 2800, 1200, 85, false);
-- SELECT * FROM detect_dark_horses_in_period('period-uuid-here', null, 20);
-- SELECT * FROM update_dark_horse_flags('period-uuid-here');

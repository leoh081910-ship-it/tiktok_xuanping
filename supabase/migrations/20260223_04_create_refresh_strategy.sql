-- Migration: 创建物化视图刷新策略
-- Created: 2026-02-23
-- Author: Claude
-- Description: 物化视图自动刷新机制和定时任务

-- 创建刷新日志表
CREATE TABLE mv_refresh_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mv_name VARCHAR(100) NOT NULL,
    refresh_type VARCHAR(20) NOT NULL,      -- 'manual' | 'scheduled' | 'trigger'
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    status VARCHAR(20) DEFAULT 'running',   -- 'running' | 'success' | 'failed'
    rows_affected INTEGER,
    error_message TEXT
);

CREATE INDEX idx_mv_refresh_logs_mv_name ON mv_refresh_logs(mv_name);
CREATE INDEX idx_mv_refresh_logs_started_at ON mv_refresh_logs(started_at);

-- 函数：带日志的刷新
CREATE OR REPLACE FUNCTION refresh_mv_with_logging(
    p_mv_name VARCHAR(100),
    p_refresh_type VARCHAR(20) DEFAULT 'manual'
)
RETURNS UUID AS $$
DECLARE
    v_log_id UUID;
    v_start_time TIMESTAMPTZ;
    v_row_count INTEGER;
BEGIN
    v_start_time := NOW();

    -- 创建日志记录
    INSERT INTO mv_refresh_logs (mv_name, refresh_type, started_at)
    VALUES (p_mv_name, p_refresh_type, v_start_time)
    RETURNING id INTO v_log_id;

    BEGIN
        -- 执行刷新
        IF p_mv_name = 'mv_dual_period_comparison' THEN
            REFRESH MATERIALIZED VIEW CONCURRENTLY mv_dual_period_comparison;

            -- 获取影响行数
            SELECT COUNT(*) INTO v_row_count FROM mv_dual_period_comparison;
        ELSE
            RAISE EXCEPTION 'Unknown materialized view: %', p_mv_name;
        END IF;

        -- 更新成功状态
        UPDATE mv_refresh_logs
        SET
            completed_at = NOW(),
            duration_ms = EXTRACT(MILLISECOND FROM (NOW() - v_start_time))::INTEGER,
            status = 'success',
            rows_affected = v_row_count
        WHERE id = v_log_id;

    EXCEPTION WHEN OTHERS THEN
        -- 更新失败状态
        UPDATE mv_refresh_logs
        SET
            completed_at = NOW(),
            duration_ms = EXTRACT(MILLISECOND FROM (NOW() - v_start_time))::INTEGER,
            status = 'failed',
            error_message = SQLERRM
        WHERE id = v_log_id;

        RAISE;
    END;

    RETURN v_log_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION refresh_mv_with_logging IS '带日志记录的物化视图刷新';

-- 函数：刷新所有物化视图
CREATE OR REPLACE FUNCTION refresh_all_materialized_views()
RETURNS TABLE (
    mv_name VARCHAR(100),
    log_id UUID,
    status VARCHAR(20)
) AS $$
DECLARE
    v_log_id UUID;
BEGIN
    -- 刷新双周期对比视图
    v_log_id := refresh_mv_with_logging('mv_dual_period_comparison', 'batch');
    mv_name := 'mv_dual_period_comparison';
    log_id := v_log_id;
    status := 'success';
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION refresh_all_materialized_views IS '批量刷新所有物化视图';

-- 创建触发器：数据变更时自动刷新
-- 注意：频繁刷新可能影响性能，可根据实际情况调整
CREATE OR REPLACE FUNCTION trigger_refresh_mv_dual_period()
RETURNS TRIGGER AS $$
BEGIN
    -- 异步刷新（使用 pg_cron 或外部调度）
    -- 这里仅记录需要刷新，实际刷新由定时任务处理
    PERFORM pg_notify('mv_refresh_needed', 'mv_dual_period_comparison');
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 触发器：period_products 变更时通知刷新
CREATE TRIGGER trigger_notify_mv_refresh
    AFTER INSERT OR UPDATE OR DELETE ON period_products
    FOR EACH STATEMENT
    EXECUTE FUNCTION trigger_refresh_mv_dual_period();

COMMENT ON FUNCTION trigger_refresh_mv_dual_period IS '数据变更时通知物化视图需要刷新';

-- 创建统计视图：刷新历史
CREATE OR REPLACE VIEW mv_refresh_stats AS
SELECT
    mv_name,
    COUNT(*) as total_refreshes,
    COUNT(*) FILTER (WHERE status = 'success') as successful_refreshes,
    COUNT(*) FILTER (WHERE status = 'failed') as failed_refreshes,
    ROUND(AVG(duration_ms) FILTER (WHERE status = 'success'), 2) as avg_duration_ms,
    MAX(started_at) as last_refresh_at,
    MAX(rows_affected) FILTER (WHERE status = 'success') as last_row_count
FROM mv_refresh_logs
GROUP BY mv_name;

COMMENT ON VIEW mv_refresh_stats IS '物化视图刷新统计';

-- 手动刷新函数（供外部调用）
CREATE OR REPLACE FUNCTION manual_refresh_dual_period_comparison()
RETURNS JSONB AS $$
DECLARE
    v_log_id UUID;
    v_result JSONB;
BEGIN
    v_log_id := refresh_mv_with_logging('mv_dual_period_comparison', 'manual');

    SELECT jsonb_build_object(
        'success', TRUE,
        'log_id', v_log_id,
        'message', 'Materialized view refreshed successfully',
        'timestamp', NOW()
    ) INTO v_result;

    RETURN v_result;
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', FALSE,
        'error', SQLERRM,
        'timestamp', NOW()
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION manual_refresh_dual_period_comparison IS '手动刷新双周期对比物化视图（API调用）';

-- 添加表注释
COMMENT ON TABLE mv_refresh_logs IS '物化视图刷新日志';

-- 验证示例
-- SELECT * FROM refresh_mv_with_logging('mv_dual_period_comparison', 'manual');
-- SELECT * FROM refresh_all_materialized_views();
-- SELECT * FROM mv_refresh_stats;
-- SELECT * FROM manual_refresh_dual_period_comparison();

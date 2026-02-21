/**
 * 机会热度指示器
 * Phase 3: 情感激发系统 - 动机层
 *
 * 显示实时机会热度和紧迫感
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Flame, Eye, Clock, TrendingUp, Users, Zap } from 'lucide-react';

interface HeatData {
  viewCount24h: number;
  viewTrend: 'up' | 'down' | 'stable';
  estimatedWindowDays: number;
  competitorActivity: 'high' | 'medium' | 'low';
  socialBuzzLevel: number;
}

interface OpportunityHeatIndicatorProps {
  productId: string;
  className?: string;
}

export function OpportunityHeatIndicator({
  productId,
  className = '',
}: OpportunityHeatIndicatorProps) {
  const [heatData, setHeatData] = useState<HeatData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // 模拟实时数据更新
  useEffect(() => {
    // 生成模拟热度数据
    const generateHeatData = (): HeatData => ({
      viewCount24h: Math.floor(Math.random() * 500) + 50,
      viewTrend: Math.random() > 0.5 ? 'up' : Math.random() > 0.5 ? 'stable' : 'down',
      estimatedWindowDays: Math.floor(Math.random() * 14) + 3,
      competitorActivity: Math.random() > 0.6 ? 'high' : Math.random() > 0.3 ? 'medium' : 'low',
      socialBuzzLevel: Math.floor(Math.random() * 100),
    });

    setHeatData(generateHeatData());

    // 每30秒更新一次
    const interval = setInterval(() => {
      setHeatData(generateHeatData());
      setLastUpdated(new Date());
    }, 30000);

    return () => clearInterval(interval);
  }, [productId]);

  if (!heatData) return null;

  const getHeatLevel = () => {
    const score = heatData.viewCount24h + heatData.socialBuzzLevel;
    if (score > 400) return { level: 'hot', color: 'text-red-500', bg: 'bg-red-50' };
    if (score > 200) return { level: 'warm', color: 'text-orange-500', bg: 'bg-orange-50' };
    return { level: 'cool', color: 'text-blue-500', bg: 'bg-blue-50' };
  };

  const heat = getHeatLevel();

  return (
    <Card className={`${className} overflow-hidden`}>
      <CardContent className="p-4">
        {/* 热度标题 */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Flame className={`w-5 h-5 mr-2 ${heat.color}`} />
            </motion.div>
            <span className="font-medium">机会热度</span>
          </div>
          <Badge className={heat.bg}>
            {heat.level === 'hot' ? '🔥 火热' : heat.level === 'warm' ? '⚡ 升温' : '❄️ 冷静'}
          </Badge>
        </div>

        {/* 24小时查看数 */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center text-sm text-muted-foreground">
            <Eye className="w-4 h-4 mr-1" />
            过去24小时
          </div>
          <div className="flex items-center">
            <span className="font-bold text-lg mr-1">{heatData.viewCount24h}</span>
            <span className="text-xs text-muted-foreground">人查看</span>
            {heatData.viewTrend === 'up' && (
              <TrendingUp className="w-4 h-4 ml-1 text-green-500" />
            )}
          </div>
        </div>

        {/* 时间窗口 */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center text-sm text-muted-foreground">
            <Clock className="w-4 h-4 mr-1" />
            机会窗口
          </div>
          <div className="flex items-center">
            <span className="font-bold text-lg mr-1">{heatData.estimatedWindowDays}</span>
            <span className="text-xs text-muted-foreground">天</span>
          </div>
        </div>

        {/* 竞品活跃度 */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center text-sm text-muted-foreground">
            <Users className="w-4 h-4 mr-1" />
            竞品活跃度
          </div>
          <Badge
            variant={
              heatData.competitorActivity === 'high'
                ? 'destructive'
                : heatData.competitorActivity === 'medium'
                ? 'default'
                : 'secondary'
            }
          >
            {heatData.competitorActivity === 'high'
              ? '高'
              : heatData.competitorActivity === 'medium'
              ? '中'
              : '低'}
          </Badge>
        </div>

        {/* 社交热度条 */}
        <div className="mt-3">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>社交热度</span>
            <span>{heatData.socialBuzzLevel}%</span>
          </div>
          <Progress value={heatData.socialBuzzLevel} className="h-1.5" />
        </div>

        {/* 更新时间 */}
        <div className="text-xs text-muted-foreground mt-3 text-right">
          更新于 {lastUpdated.toLocaleTimeString()}
        </div>
      </CardContent>
    </Card>
  );
}

export default OpportunityHeatIndicator;

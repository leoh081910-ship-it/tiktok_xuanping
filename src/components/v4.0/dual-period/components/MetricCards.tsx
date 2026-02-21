/**
 * 指标卡片组件
 * 显示双周期对比的关键统计数据
 *
 * @module components/v4.0/dual-period/components/MetricCards
 */

import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Sparkles,
  Target,
  Package,
  Zap,
} from 'lucide-react';
import type { DualPeriodStats } from '@/types/dual-period';

interface MetricCardsProps {
  stats: DualPeriodStats | null;
  isLoading?: boolean;
}

interface MetricCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color: string;
  isLoading?: boolean;
}

/**
 * 单个指标卡片
 */
const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  color,
  isLoading,
}) => {
  const trendIcon =
    trend === 'up' ? (
      <TrendingUp className="w-4 h-4" />
    ) : trend === 'down' ? (
      <TrendingDown className="w-4 h-4" />
    ) : null;

  const trendColor =
    trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500';

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          {isLoading ? (
            <div className="h-8 w-24 bg-gray-200 animate-pulse rounded" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{value}</span>
              {trendIcon && <span className={trendColor}>{trendIcon}</span>}
            </div>
          )}
          {subtitle && !isLoading && (
            <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
          )}
        </div>
        <div
          className="p-3 rounded-lg"
          style={{ backgroundColor: `${color}15` }}
        >
          <div style={{ color }}>{icon}</div>
        </div>
      </div>
    </div>
  );
};

/**
 * 指标卡片组
 */
export const MetricCards: React.FC<MetricCardsProps> = ({
  stats,
  isLoading = false,
}) => {
  const formatNumber = (num: number): string => {
    if (num >= 10000) {
      return `${(num / 10000).toFixed(1)}万`;
    }
    return num.toLocaleString();
  };

  const formatPercent = (num: number): string => {
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(1)}%`;
  };

  const metrics: MetricCardProps[] = [
    {
      title: '产品总数',
      value: stats ? formatNumber(stats.total) : '-',
      subtitle: '本期上榜产品',
      icon: <Package className="w-5 h-5" />,
      color: '#3B82F6', // blue
      isLoading,
    },
    {
      title: '新上榜',
      value: stats ? formatNumber(stats.newEntries) : '-',
      subtitle: stats
        ? `${((stats.newEntries / Math.max(stats.total, 1)) * 100).toFixed(1)}%`
        : undefined,
      icon: <Sparkles className="w-5 h-5" />,
      trend: 'up',
      color: '#8B5CF6', // purple
      isLoading,
    },
    {
      title: '上升产品',
      value: stats ? formatNumber(stats.rising) : '-',
      subtitle: stats
        ? `${((stats.rising / Math.max(stats.total, 1)) * 100).toFixed(1)}%`
        : undefined,
      icon: <TrendingUp className="w-5 h-5" />,
      trend: 'up',
      color: '#10B981', // green
      isLoading,
    },
    {
      title: '下降产品',
      value: stats ? formatNumber(stats.falling) : '-',
      subtitle: stats
        ? `${((stats.falling / Math.max(stats.total, 1)) * 100).toFixed(1)}%`
        : undefined,
      icon: <TrendingDown className="w-5 h-5" />,
      trend: 'down',
      color: '#EF4444', // red
      isLoading,
    },
    {
      title: '黑马产品',
      value: stats ? formatNumber(stats.darkHorses) : '-',
      subtitle: '高潜力产品',
      icon: <Zap className="w-5 h-5" />,
      trend: 'up',
      color: '#F59E0B', // orange
      isLoading,
    },
    {
      title: '平均增长率',
      value: stats ? formatPercent(stats.avgGrowth) : '-',
      subtitle: stats
        ? `最高 ${formatPercent(stats.maxGrowth)}`
        : undefined,
      icon: <Target className="w-5 h-5" />,
      trend: stats && stats.avgGrowth >= 0 ? 'up' : 'down',
      color: '#06B6D4', // cyan
      isLoading,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {metrics.map((metric, index) => (
        <MetricCard key={index} {...metric} />
      ))}
    </div>
  );
};

export default MetricCards;

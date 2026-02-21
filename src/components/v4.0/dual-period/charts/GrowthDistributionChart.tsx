/**
 * 增长率分布图
 * 柱状图展示产品增长率的分布情况
 *
 * @module components/v4.0/dual-period/charts/GrowthDistributionChart
 */

import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import type { DualPeriodProduct } from '@/types/dual-period';

interface GrowthDistributionChartProps {
  products: DualPeriodProduct[];
  isLoading?: boolean;
}

/**
 * 增长率区间定义
 */
const GROWTH_RANGES = [
  { min: -Infinity, max: -50, label: '暴跌', color: '#DC2626' },
  { min: -50, max: -20, label: '下降', color: '#EF4444' },
  { min: -20, max: -5, label: '微降', color: '#F87171' },
  { min: -5, max: 5, label: '持平', color: '#9CA3AF' },
  { min: 5, max: 20, label: '微增', color: '#6EE7B7' },
  { min: 20, max: 50, label: '增长', color: '#34D399' },
  { min: 50, max: 100, label: '飙升', color: '#10B981' },
  { min: 100, max: Infinity, label: '爆发', color: '#059669' },
];

interface ChartData {
  range: string;
  label: string;
  count: number;
  color: string;
  percentage: number;
}

/**
 * 增长率分布图
 */
export const GrowthDistributionChart: React.FC<GrowthDistributionChartProps> = ({
  products,
  isLoading = false,
}) => {
  // 计算分布数据
  const data = useMemo((): ChartData[] => {
    const distribution = GROWTH_RANGES.map((range) => ({
      ...range,
      count: 0,
    }));

    // 统计每个区间的产品数量
    products.forEach((product) => {
      const growth = product.diff.growthRate;
      if (growth == null) return;

      const rangeIndex = GROWTH_RANGES.findIndex(
        (r) => growth >= r.min && growth < r.max
      );
      if (rangeIndex !== -1) {
        distribution[rangeIndex].count++;
      }
    });

    const total = products.length || 1;

    return distribution.map((item) => ({
      range: `${item.min === -Infinity ? '-∞' : item.min}% ~ ${item.max === Infinity ? '+∞' : item.max}%`,
      label: item.label,
      count: item.count,
      color: item.color,
      percentage: Math.round((item.count / total) * 1000) / 10,
    }));
  }, [products]);

  // 计算统计信息
  const stats = useMemo(() => {
    const growthRates = products
      .map((p) => p.diff.growthRate)
      .filter((g): g is number => g != null);

    if (growthRates.length === 0) {
      return { avg: 0, median: 0, max: 0, min: 0 };
    }

    const sorted = [...growthRates].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const avg = sum / sorted.length;
    const median =
      sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];

    return {
      avg: Math.round(avg * 10) / 10,
      median: Math.round(median * 10) / 10,
      max: Math.max(...sorted),
      min: Math.min(...sorted),
    };
  }, [products]);

  // 自定义 Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload as ChartData;
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
          <p className="font-medium text-gray-900">{item.label}</p>
          <p className="text-sm text-gray-500">{item.range}</p>
          <div className="mt-2 pt-2 border-t border-gray-100">
            <p className="text-2xl font-bold" style={{ color: item.color }}>
              {item.count}
            </p>
            <p className="text-sm text-gray-500">{item.percentage}% 的产品</p>
          </div>
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 h-80 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="mt-2 text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 h-80 flex items-center justify-center">
        <p className="text-gray-500">暂无数据</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            增长率分布
          </h3>
          <p className="text-sm text-gray-500">
            共 {products.length} 个产品
          </p>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="text-right">
            <p className="text-gray-500">平均增长率</p>
            <p
              className={`font-bold ${
                stats.avg >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {stats.avg >= 0 ? '+' : ''}
              {stats.avg}%
            </p>
          </div>
          <div className="text-right">
            <p className="text-gray-500">中位数</p>
            <p
              className={`font-bold ${
                stats.median >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {stats.median >= 0 ? '+' : ''}
              {stats.median}%
            </p>
          </div>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#E5E7EB"
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#6B7280' }}
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={0} stroke="#9CA3AF" />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 图例 */}
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {GROWTH_RANGES.map((range, index) => (
          <div key={index} className="flex items-center gap-1 text-xs">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: range.color }}
            />
            <span className="text-gray-600">{range.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GrowthDistributionChart;

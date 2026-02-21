/**
 * 排名变化散点图
 * 展示参考期排名 vs 本期排名的散点图
 *
 * @module components/v4.0/dual-period/charts/RankChangeScatter
 */

import React, { useMemo, useState } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ZAxis,
  Cell,
} from 'recharts';
import type { DualPeriodProduct } from '@/types/dual-period';

interface RankChangeScatterProps {
  products: DualPeriodProduct[];
  isLoading?: boolean;
  onProductClick?: (product: DualPeriodProduct) => void;
}

interface ScatterData {
  x: number; // 参考期排名
  y: number; // 本期排名
  z: number; // 点大小（基于综合评分）
  product: DualPeriodProduct;
}

/**
 * 排名变化散点图
 */
export const RankChangeScatter: React.FC<RankChangeScatterProps> = ({
  products,
  isLoading = false,
  onProductClick,
}) => {
  const [hoveredProduct, setHoveredProduct] = useState<string | null>(null);

  // 准备散点数据
  const data = useMemo((): ScatterData[] => {
    return products
      .filter(
        (p) =>
          p.diff.referenceRank != null &&
          p.current.rankTotal != null &&
          !p.diff.isNewEntry // 排除新品（没有参考期排名）
      )
      .map((product) => ({
        x: product.diff.referenceRank!,
        y: product.current.rankTotal!,
        z: product.current.scoreTotal ?? 50,
        product,
      }));
  }, [products]);

  // 统计信息
  const stats = useMemo(() => {
    const rising = data.filter((d) => d.y < d.x).length; // 排名上升（数值变小）
    const falling = data.filter((d) => d.y > d.x).length; // 排名下降（数值变大）
    const stable = data.filter((d) => d.y === d.x).length;

    return { rising, falling, stable, total: data.length };
  }, [data]);

  // 获取点的颜色
  const getPointColor = (item: ScatterData): string => {
    const { product } = item;

    // 黑马产品 - 橙色
    if (product.darkHorse?.isDarkHorse) {
      return '#F59E0B';
    }

    // 新品 - 紫色
    if (product.diff.isNewEntry) {
      return '#8B5CF6';
    }

    // 上升 - 绿色
    if (item.y < item.x) {
      return '#10B981';
    }

    // 下降 - 红色
    if (item.y > item.x) {
      return '#EF4444';
    }

    // 持平 - 灰色
    return '#6B7280';
  };

  // 自定义 Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload as ScatterData;
      const { product } = item;

      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200 max-w-xs">
          <p className="font-medium text-gray-900 line-clamp-2">
            {product.product.title}
          </p>
          <div className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">参考期排名:</span>
              <span className="font-medium">#{item.x}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">本期排名:</span>
              <span className="font-medium">#{item.y}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">排名变化:</span>
              <span
                className={`font-medium ${
                  item.x > item.y
                    ? 'text-green-600'
                    : item.x < item.y
                    ? 'text-red-600'
                    : 'text-gray-600'
                }`}
              >
                {item.x > item.y ? '+' : ''}
                {item.x - item.y}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">综合评分:</span>
              <span className="font-medium">
                {product.current.scoreTotal?.toFixed(1) ?? '-'}
              </span>
            </div>
            {product.darkHorse?.isDarkHorse && (
              <div className="mt-2 pt-2 border-t border-gray-100">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-700">
                  ⚡ 黑马 {product.darkHorse.confidence}%
                </span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="mt-2 text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 h-96 flex items-center justify-center">
        <p className="text-gray-500">暂无对比数据（需要参考期数据）</p>
      </div>
    );
  }

  // 计算最大排名值（用于设置坐标轴范围）
  const maxRank = Math.max(
    ...data.map((d) => Math.max(d.x, d.y)),
    100
  );

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            排名变化散点图
          </h3>
          <p className="text-sm text-gray-500">
            X轴: 参考期排名 | Y轴: 本期排名
          </p>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-gray-600">
              上升 {stats.rising}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span className="text-gray-600">
              下降 {stats.falling}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-500" />
            <span className="text-gray-600">
              持平 {stats.stable}
            </span>
          </div>
        </div>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              type="number"
              dataKey="x"
              name="参考期排名"
              domain={[0, maxRank]}
              tick={{ fontSize: 12, fill: '#6B7280' }}
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
              reversed={true}
              label={{
                value: '参考期排名',
                position: 'bottom',
                offset: 0,
                fill: '#6B7280',
                fontSize: 12,
              }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="本期排名"
              domain={[0, maxRank]}
              tick={{ fontSize: 12, fill: '#6B7280' }}
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
              reversed={true}
              label={{
                value: '本期排名',
                angle: -90,
                position: 'insideLeft',
                fill: '#6B7280',
                fontSize: 12,
              }}
            />
            <ZAxis type="number" dataKey="z" range={[50, 400]} />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />

            {/* 对角线（排名不变） */}
            <ReferenceLine
              segment={[
                { x: 0, y: 0 },
                { x: maxRank, y: maxRank },
              ]}
              stroke="#9CA3AF"
              strokeDasharray="5 5"
            />

            {/* 区域标注 */}
            <ReferenceLine
              x={50}
              stroke="#E5E7EB"
              strokeDasharray="3 3"
              label={{
                value: '头部',
                position: 'top',
                fill: '#9CA3AF',
                fontSize: 10,
              }}
            />
            <ReferenceLine
              y={50}
              stroke="#E5E7EB"
              strokeDasharray="3 3"
              label={{
                value: '头部',
                position: 'right',
                fill: '#9CA3AF',
                fontSize: 10,
              }}
            />

            <Scatter
              data={data}
              onClick={(item) => onProductClick?.(item.payload.product)}
              onMouseEnter={(item) =>
                setHoveredProduct(item.payload.product.current.id)
              }
              onMouseLeave={() => setHoveredProduct(null)}
            >
              {data.map((item, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={getPointColor(item)}
                  stroke={
                    hoveredProduct === item.product.current.id
                      ? '#1F2937'
                      : 'none'
                  }
                  strokeWidth={2}
                  cursor="pointer"
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* 图例说明 */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex flex-wrap gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <span className="font-medium">对角线:</span>
            <span>排名不变</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-medium">对角线上方:</span>
            <span className="text-green-600">排名上升</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-medium">对角线下方:</span>
            <span className="text-red-600">排名下降</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-medium">点大小:</span>
            <span>综合评分</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RankChangeScatter;

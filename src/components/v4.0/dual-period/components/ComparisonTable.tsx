/**
 * 对比表格组件
 * 显示双周期产品对比数据
 *
 * @module components/v4.0/dual-period/components/ComparisonTable
 */

import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Zap,
  ChevronRight,
} from 'lucide-react';
import type { DualPeriodProduct, DualPeriodStats } from '@/types/dual-period';
import { DiffCalculator, DarkHorseDetector } from '@/lib/v4.0/analysis';

interface ComparisonTableProps {
  products: DualPeriodProduct[];
  stats: DualPeriodStats | null;
  viewMode: 'all' | 'new' | 'rising' | 'darkhorse';
  sortBy: 'growth' | 'rankChange' | 'score' | 'sales';
  sortOrder: 'asc' | 'desc';
  onSortChange: (sortBy: 'growth' | 'rankChange' | 'score' | 'sales') => void;
  onProductSelect?: (product: DualPeriodProduct) => void;
  isLoading?: boolean;
}

type SortField = 'growth' | 'rankChange' | 'score' | 'sales';

/**
 * 对比表格
 */
export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  products,
  stats,
  viewMode,
  sortBy,
  sortOrder,
  onSortChange,
  onProductSelect,
  isLoading = false,
}) => {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // 过滤和排序产品
  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // 应用视图模式过滤
    switch (viewMode) {
      case 'new':
        filtered = filtered.filter((p) => p.diff.isNewEntry);
        break;
      case 'rising':
        filtered = filtered.filter(
          (p) => (p.diff.rankChange ?? 0) > 0 || (p.diff.growthRate ?? 0) > 0
        );
        break;
      case 'darkhorse':
        filtered = filtered.filter((p) => p.darkHorse?.isDarkHorse);
        break;
      default:
        break;
    }

    // 排序
    filtered.sort((a, b) => {
      let valueA: number;
      let valueB: number;

      switch (sortBy) {
        case 'growth':
          valueA = a.diff.growthRate ?? -Infinity;
          valueB = b.diff.growthRate ?? -Infinity;
          break;
        case 'rankChange':
          valueA = a.diff.rankChange ?? -Infinity;
          valueB = b.diff.rankChange ?? -Infinity;
          break;
        case 'score':
          valueA = a.current.scoreTotal ?? 0;
          valueB = b.current.scoreTotal ?? 0;
          break;
        case 'sales':
          valueA = a.current.sales ?? 0;
          valueB = b.current.sales ?? 0;
          break;
        default:
          valueA = 0;
          valueB = 0;
      }

      return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
    });

    return filtered;
  }, [products, viewMode, sortBy, sortOrder]);

  // 切换行展开
  const toggleRow = (productId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(productId)) {
      newExpanded.delete(productId);
    } else {
      newExpanded.add(productId);
    }
    setExpandedRows(newExpanded);
  };

  // 格式化数字
  const formatNumber = (num: number | undefined | null): string => {
    if (num == null) return '-';
    if (num >= 10000) {
      return `${(num / 10000).toFixed(1)}万`;
    }
    return num.toLocaleString();
  };

  // 格式化百分比
  const formatPercent = (num: number | undefined | null): string => {
    if (num == null) return '-';
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(1)}%`;
  };

  // 排序按钮
  const SortHeader: React.FC<{
    field: SortField;
    children: React.ReactNode;
  }> = ({ field, children }) => (
    <button
      onClick={() => onSortChange(field)}
      className="flex items-center gap-1 hover:text-blue-600 transition-colors"
    >
      {children}
      {sortBy === field && (
        sortOrder === 'asc' ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )
      )}
    </button>
  );

  // 状态徽章
  const StatusBadge: React.FC<{ product: DualPeriodProduct }> = ({
    product,
  }) => {
    if (product.diff.isNewEntry) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
          <Sparkles className="w-3 h-3" />
          新品
        </span>
      );
    }

    if (product.darkHorse?.isDarkHorse) {
      const level = DarkHorseDetector.getLevel(product.darkHorse.confidence);
      return (
        <span
          className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium"
          style={{
            backgroundColor: `${level.color}20`,
            color: level.color,
          }}
        >
          <Zap className="w-3 h-3" />
          黑马
        </span>
      );
    }

    if ((product.diff.rankChange ?? 0) > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
          <TrendingUp className="w-3 h-3" />
          上升
        </span>
      );
    }

    if ((product.diff.rankChange ?? 0) < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
          <TrendingDown className="w-3 h-3" />
          下降
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
        <Minus className="w-3 h-3" />
        持平
      </span>
    );
  };

  // 增长率单元格
  const GrowthCell: React.FC<{ value: number | null }> = ({ value }) => {
    if (value == null) {
      return <span className="text-gray-400">-</span>;
    }

    const level = DiffCalculator.getGrowthLevel(value);
    const isPositive = value >= 0;

    return (
      <span
        className={`inline-flex items-center gap-1 font-medium ${
          isPositive ? 'text-green-600' : 'text-red-600'
        }`}
      >
        {isPositive ? (
          <TrendingUp className="w-4 h-4" />
        ) : (
          <TrendingDown className="w-4 h-4" />
        )}
        {formatPercent(value)}
      </span>
    );
  };

  // 排名变化单元格
  const RankChangeCell: React.FC<{ value: number | null }> = ({ value }) => {
    if (value == null) {
      return <span className="text-gray-400">-</span>;
    }

    const level = DiffCalculator.getRankChangeLevel(value);

    return (
      <span
        className={`inline-flex items-center gap-1 font-medium ${
          value > 0
            ? 'text-green-600'
            : value < 0
            ? 'text-red-600'
            : 'text-gray-600'
        }`}
      >
        {value > 0 ? (
          <>
            <TrendingUp className="w-4 h-4" />
            +{value}
          </>
        ) : value < 0 ? (
          <>
            <TrendingDown className="w-4 h-4" />
            {value}
          </>
        ) : (
          <>
            <Minus className="w-4 h-4" />
            0
          </>
        )}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-8 text-center">
          <div className="inline-block w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="mt-2 text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (filteredProducts.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <p className="text-gray-500">暂无数据</p>
        {viewMode !== 'all' && (
          <p className="text-sm text-gray-400 mt-1">
            尝试切换其他视图模式
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                状态
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                产品
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                本期排名
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                参考排名
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                <SortHeader field="rankChange">排名变化</SortHeader>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                <SortHeader field="growth">增长率</SortHeader>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                本期销量
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                <SortHeader field="score">综合评分</SortHeader>
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-10">
                {/* 展开按钮列 */}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredProducts.map((product) => {
              const isExpanded = expandedRows.has(product.current.id);

              return (
                <React.Fragment key={product.current.id}>
                  <tr
                    className={`hover:bg-gray-50 cursor-pointer transition-colors ${
                      product.darkHorse?.isDarkHorse ? 'bg-orange-50/50' : ''
                    }`}
                    onClick={() => onProductSelect?.(product)}
                  >
                    <td className="px-4 py-3">
                      <StatusBadge product={product} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {product.product.imageUrl && (
                          <img
                            src={product.product.imageUrl}
                            alt={product.product.title}
                            className="w-10 h-10 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <p className="font-medium text-gray-900 line-clamp-1">
                            {product.product.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {product.product.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-medium">
                        {product.current.rankTotal
                          ? `#${product.current.rankTotal}`
                          : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-gray-500">
                        {product.diff.referenceRank
                          ? `#${product.diff.referenceRank}`
                          : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <RankChangeCell value={product.diff.rankChange} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <GrowthCell value={product.diff.growthRate} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      {formatNumber(product.current.sales)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2 py-1 rounded text-sm font-medium ${
                          (product.current.scoreTotal ?? 0) >= 80
                            ? 'bg-green-100 text-green-700'
                            : (product.current.scoreTotal ?? 0) >= 60
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {product.current.scoreTotal?.toFixed(1) ?? '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRow(product.current.id);
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                      >
                        <ChevronRight
                          className={`w-4 h-4 text-gray-400 transition-transform ${
                            isExpanded ? 'rotate-90' : ''
                          }`}
                        />
                      </button>
                    </td>
                  </tr>

                  {/* 展开详情 */}
                  {isExpanded && (
                    <tr className="bg-gray-50">
                      <td colSpan={9} className="px-4 py-4">
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500 mb-1">黑马识别</p>
                            {product.darkHorse?.isDarkHorse ? (
                              <div>
                                <p className="font-medium text-orange-600">
                                  {DarkHorseDetector.getLevel(product.darkHorse.confidence).label}
                                </p>
                                <p className="text-xs text-gray-500">
                                  置信度: {product.darkHorse.confidence}%
                                </p>
                                <ul className="mt-1 text-xs text-gray-600">
                                  {product.darkHorse.reasons.map((reason, i) => (
                                    <li key={i}>• {reason}</li>
                                  ))}
                                </ul>
                              </div>
                            ) : (
                              <p className="text-gray-400">非黑马</p>
                            )}
                          </div>
                          <div>
                            <p className="text-gray-500 mb-1">趋势分析</p>
                            {product.trend ? (
                              <div>
                                <p className="font-medium">
                                  {product.trend.direction === 'rising'
                                    ? '↗️ 上升'
                                    : product.trend.direction === 'falling'
                                    ? '↘️ 下降'
                                    : '➡️ 稳定'}
                                </p>
                                <p className="text-xs text-gray-500">
                                  强度: {product.trend.strength}% | 动量: {product.trend.momentum}
                                </p>
                              </div>
                            ) : (
                              <p className="text-gray-400">无趋势数据</p>
                            )}
                          </div>
                          <div>
                            <p className="text-gray-500 mb-1">销售对比</p>
                            <div className="space-y-1">
                              <p>
                                <span className="text-gray-400">本期:</span>{' '}
                                {formatNumber(product.current.sales)}
                              </p>
                              <p>
                                <span className="text-gray-400">参考:</span>{' '}
                                {formatNumber(product.diff.referenceSales)}
                              </p>
                              <p>
                                <span className="text-gray-400">GMV:</span>{' '}
                                {formatNumber(product.current.gmv)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 分页信息 */}
      <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 text-sm text-gray-500">
        显示 {filteredProducts.length} 条数据
        {viewMode !== 'all' && `（${viewMode} 视图）`}
      </div>
    </div>
  );
};

export default ComparisonTable;

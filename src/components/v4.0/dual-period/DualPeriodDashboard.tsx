/**
 * 双周期对比仪表板
 * 主容器组件，整合所有双周期对比功能
 *
 * @module components/v4.0/dual-period/DualPeriodDashboard
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  Filter,
  Download,
  RefreshCw,
  LayoutGrid,
  Table,
  Zap,
} from 'lucide-react';
import { useDualPeriodData, useAvailablePeriods } from './hooks/useDualPeriodData';
import { PeriodSelector } from './components/PeriodSelector';
import { MetricCards } from './components/MetricCards';
import { ComparisonTable } from './components/ComparisonTable';
import { GrowthDistributionChart } from './charts/GrowthDistributionChart';
import { RankChangeScatter } from './charts/RankChangeScatter';
import type {
  PeriodInfo,
  DualPeriodProduct,
  DualPeriodRequest,
} from '@/types/dual-period';

type ViewMode = 'all' | 'new' | 'rising' | 'darkhorse';
type SortField = 'growth' | 'rankChange' | 'score' | 'sales';
type DisplayMode = 'table' | 'charts';

interface DualPeriodDashboardProps {
  initialCurrentPeriod?: PeriodInfo;
  initialReferencePeriod?: PeriodInfo;
}

/**
 * 双周期对比仪表板
 */
export const DualPeriodDashboard: React.FC<DualPeriodDashboardProps> = ({
  initialCurrentPeriod,
  initialReferencePeriod,
}) => {
  // 状态管理
  const [currentPeriod, setCurrentPeriod] = useState<PeriodInfo | null>(
    initialCurrentPeriod ?? null
  );
  const [referencePeriod, setReferencePeriod] = useState<PeriodInfo | null>(
    initialReferencePeriod ?? null
  );
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [sortBy, setSortBy] = useState<SortField>('growth');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('table');
  const [selectedProduct, setSelectedProduct] = useState<DualPeriodProduct | null>(null);

  // 获取可用周期列表
  const { periods, isLoading: periodsLoading } = useAvailablePeriods();

  // 构建请求参数
  const request: DualPeriodRequest | null = useMemo(() => {
    if (!currentPeriod || !referencePeriod) return null;

    return {
      currentPeriodId: currentPeriod.id,
      referencePeriodId: referencePeriod.id,
      filters: {
        viewMode,
      },
      sortBy,
      sortOrder,
    };
  }, [currentPeriod, referencePeriod, viewMode, sortBy, sortOrder]);

  // 获取数据
  const {
    products,
    stats,
    isLoading: dataLoading,
    error,
    refetch,
  } = useDualPeriodData(request, {
    enableCache: true,
    retryCount: 3,
  });

  // 交换周期
  const handleSwap = useCallback(() => {
    if (currentPeriod && referencePeriod) {
      setCurrentPeriod(referencePeriod);
      setReferencePeriod(currentPeriod);
    }
  }, [currentPeriod, referencePeriod]);

  // 处理排序变化
  const handleSortChange = useCallback((field: SortField) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  }, [sortBy]);

  // 导出数据
  const handleExport = useCallback(() => {
    const csvData = products.map((p) => ({
      产品ID: p.product.productId,
      产品名称: p.product.title,
      类别: p.product.category,
      本期排名: p.current.rankTotal,
      参考排名: p.diff.referenceRank,
      排名变化: p.diff.rankChange,
      增长率: p.diff.growthRate,
      本期销量: p.current.sales,
      参考销量: p.diff.referenceSales,
      综合评分: p.current.scoreTotal,
      是否新品: p.diff.isNewEntry ? '是' : '否',
      是否黑马: p.darkHorse?.isDarkHorse ? '是' : '否',
    }));

    const headers = Object.keys(csvData[0] || {});
    const csv = [
      headers.join(','),
      ...csvData.map((row) =>
        headers.map((h) => `"${(row as any)[h] ?? ''}"`).join(',')
      ),
    ].join('\n');

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `双周期对比_${currentPeriod?.periodDate}_${referencePeriod?.periodDate}.csv`;
    link.click();
  }, [products, currentPeriod, referencePeriod]);

  // 视图模式选项
  const viewModeOptions: { value: ViewMode; label: string; icon: React.ReactNode }[] = [
    { value: 'all', label: '全部', icon: <LayoutGrid className="w-4 h-4" /> },
    { value: 'new', label: '新品', icon: <Zap className="w-4 h-4" /> },
    { value: 'rising', label: '上升', icon: <TrendingUp className="w-4 h-4" /> },
    { value: 'darkhorse', label: '黑马', icon: <Zap className="w-4 h-4" /> },
  ];

  // 显示模式选项
  const displayModeOptions: { value: DisplayMode; label: string; icon: React.ReactNode }[] = [
    { value: 'table', label: '表格', icon: <Table className="w-4 h-4" /> },
    { value: 'charts', label: '图表', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 头部 */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  双周期对比分析
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  对比两个周期的产品表现，识别趋势和黑马
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={refetch}
                  disabled={dataLoading}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
                  刷新
                </button>
                <button
                  onClick={handleExport}
                  disabled={products.length === 0}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  导出
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 主内容 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* 周期选择器 */}
        <div className="mb-6">
          <PeriodSelector
            periods={periods}
            currentPeriod={currentPeriod}
            referencePeriod={referencePeriod}
            onCurrentChange={setCurrentPeriod}
            onReferenceChange={setReferencePeriod}
            onSwap={handleSwap}
            isLoading={periodsLoading}
          />
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-red-600">{error.message}</p>
          </div>
        )}

        {/* 指标卡片 */}
        <div className="mb-6">
          <MetricCards stats={stats} isLoading={dataLoading} />
        </div>

        {/* 工具栏 */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          {/* 视图模式切换 */}
          <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-gray-200">
            {viewModeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setViewMode(option.value)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  viewMode === option.value
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {option.icon}
                {option.label}
                {stats && option.value !== 'all' && (
                  <span className="ml-1 text-xs bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded-full">
                    {option.value === 'new'
                      ? stats.newEntries
                      : option.value === 'rising'
                      ? stats.rising
                      : option.value === 'darkhorse'
                      ? stats.darkHorses
                      : stats.total}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* 显示模式切换 */}
          <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-gray-200">
            {displayModeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setDisplayMode(option.value)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  displayMode === option.value
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {option.icon}
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* 内容区域 */}
        {displayMode === 'table' ? (
          <ComparisonTable
            products={products}
            stats={stats}
            viewMode={viewMode}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
            onProductSelect={setSelectedProduct}
            isLoading={dataLoading}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GrowthDistributionChart
              products={products}
              isLoading={dataLoading}
            />
            <RankChangeScatter
              products={products}
              isLoading={dataLoading}
              onProductClick={setSelectedProduct}
            />
          </div>
        )}
      </div>

      {/* 产品详情弹窗 */}
      {selectedProduct && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  {selectedProduct.product.imageUrl && (
                    <img
                      src={selectedProduct.product.imageUrl}
                      alt={selectedProduct.product.title}
                      className="w-20 h-20 rounded-xl object-cover"
                    />
                  )}
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {selectedProduct.product.title}
                    </h2>
                    <p className="text-gray-500">
                      {selectedProduct.product.category}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      {selectedProduct.diff.isNewEntry && (
                        <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                          新品
                        </span>
                      )}
                      {selectedProduct.darkHorse?.isDarkHorse && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">
                          黑马 {selectedProduct.darkHorse.confidence}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* 排名对比 */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-gray-500">参考期排名</p>
                  <p className="text-2xl font-bold text-gray-900">
                    #{selectedProduct.diff.referenceRank ?? '-'}
                  </p>
                </div>
                <div className="bg-blue-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-blue-600">本期排名</p>
                  <p className="text-2xl font-bold text-blue-700">
                    #{selectedProduct.current.rankTotal ?? '-'}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-gray-500">排名变化</p>
                  <p
                    className={`text-2xl font-bold ${
                      (selectedProduct.diff.rankChange ?? 0) > 0
                        ? 'text-green-600'
                        : (selectedProduct.diff.rankChange ?? 0) < 0
                        ? 'text-red-600'
                        : 'text-gray-600'
                    }`}
                  >
                    {(selectedProduct.diff.rankChange ?? 0) > 0 ? '+' : ''}
                    {selectedProduct.diff.rankChange ?? '-'}
                  </p>
                </div>
              </div>

              {/* 销量对比 */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-gray-500">参考期销量</p>
                  <p className="text-xl font-bold text-gray-900">
                    {selectedProduct.diff.referenceSales?.toLocaleString() ?? '-'}
                  </p>
                </div>
                <div className="bg-blue-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-blue-600">本期销量</p>
                  <p className="text-xl font-bold text-blue-700">
                    {selectedProduct.current.sales?.toLocaleString() ?? '-'}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <p className="text-sm text-gray-500">增长率</p>
                  <p
                    className={`text-xl font-bold ${
                      (selectedProduct.diff.growthRate ?? 0) >= 0
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {(selectedProduct.diff.growthRate ?? 0) >= 0 ? '+' : ''}
                    {selectedProduct.diff.growthRate?.toFixed(1) ?? '-'}%
                  </p>
                </div>
              </div>

              {/* 评分详情 */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="font-semibold text-gray-900 mb-4">八维度评分</h3>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: '社媒热度', value: selectedProduct.current.scoreSocialBuzz },
                    { label: '价格套利', value: selectedProduct.current.scorePriceArbitrage },
                    { label: '市场验证', value: selectedProduct.current.scoreMarketValidation },
                    { label: '视觉趋势', value: selectedProduct.current.scoreVisualTrend },
                    { label: '视频互动', value: selectedProduct.current.scoreVideoEngagement },
                    { label: '价格竞争力', value: selectedProduct.current.scorePriceCompetitive },
                    { label: '增长潜力', value: selectedProduct.current.scoreGrowthPotential },
                    { label: '评论质量', value: selectedProduct.current.scoreReviewQuality },
                  ].map((item) => (
                    <div key={item.label} className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500">{item.label}</p>
                      <p className="text-lg font-bold text-gray-900">
                        {item.value?.toFixed(1) ?? '-'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 黑马理由 */}
              {selectedProduct.darkHorse?.isDarkHorse && (
                <div className="border-t border-gray-200 pt-6 mt-6">
                  <h3 className="font-semibold text-gray-900 mb-4">
                    黑马识别理由
                  </h3>
                  <ul className="space-y-2">
                    {selectedProduct.darkHorse.reasons.map((reason, index) => (
                      <li
                        key={index}
                        className="flex items-center gap-2 text-sm text-gray-700"
                      >
                        <span className="w-2 h-2 bg-orange-500 rounded-full" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DualPeriodDashboard;

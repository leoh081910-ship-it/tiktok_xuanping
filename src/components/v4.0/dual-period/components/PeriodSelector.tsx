/**
 * 周期选择器组件
 * 选择本期和参考期
 *
 * @module components/v4.0/dual-period/components/PeriodSelector
 */

import React, { useState, useMemo } from 'react';
import { Calendar, ChevronDown, ArrowRight, RefreshCw } from 'lucide-react';
import type { PeriodInfo } from '@/types/dual-period';

interface PeriodSelectorProps {
  periods: PeriodInfo[];
  currentPeriod: PeriodInfo | null;
  referencePeriod: PeriodInfo | null;
  onCurrentChange: (period: PeriodInfo) => void;
  onReferenceChange: (period: PeriodInfo) => void;
  onSwap?: () => void;
  isLoading?: boolean;
}

/**
 * 周期选择器
 */
export const PeriodSelector: React.FC<PeriodSelectorProps> = ({
  periods,
  currentPeriod,
  referencePeriod,
  onCurrentChange,
  onReferenceChange,
  onSwap,
  isLoading = false,
}) => {
  const [showCurrentDropdown, setShowCurrentDropdown] = useState(false);
  const [showReferenceDropdown, setShowReferenceDropdown] = useState(false);

  // 按日期分组
  const groupedPeriods = useMemo(() => {
    const groups: Record<string, PeriodInfo[]> = {};

    periods.forEach((period) => {
      const key = `${period.year}-${String(period.month || 1).padStart(2, '0')}`;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(period);
    });

    return groups;
  }, [periods]);

  // 格式化周期显示
  const formatPeriod = (period: PeriodInfo | null): string => {
    if (!period) return '选择周期';

    const date = new Date(period.periodDate);
    const typeLabel =
      period.periodType === 'day'
        ? '日'
        : period.periodType === 'week'
        ? '周'
        : '月';

    if (period.periodType === 'week' && period.weekNumber) {
      return `${period.year}年第${period.weekNumber}${typeLabel}`;
    }

    if (period.periodType === 'month' && period.month) {
      return `${period.year}年${period.month}${typeLabel}`;
    }

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  // 格式化日期范围
  const formatDateRange = (period: PeriodInfo | null): string => {
    if (!period) return '';
    return `${period.dateStart} 至 ${period.dateEnd}`;
  };

  // 获取周期标签颜色
  const getPeriodTypeColor = (type: string): string => {
    switch (type) {
      case 'day':
        return 'bg-blue-100 text-blue-700';
      case 'week':
        return 'bg-green-100 text-green-700';
      case 'month':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  // 周期卡片组件
  const PeriodCard: React.FC<{
    title: string;
    period: PeriodInfo | null;
    isOpen: boolean;
    onToggle: () => void;
    onSelect: (period: PeriodInfo) => void;
    bgColor: string;
  }> = ({ title, period, isOpen, onToggle, onSelect, bgColor }) => (
    <div className="relative">
      <div
        className={`${bgColor} rounded-xl p-4 cursor-pointer hover:opacity-90 transition-opacity`}
        onClick={onToggle}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium opacity-80">{title}</p>
            <p className="text-lg font-bold mt-1">
              {isLoading ? (
                <span className="inline-block w-24 h-6 bg-white/30 animate-pulse rounded" />
              ) : (
                formatPeriod(period)
              )}
            </p>
            {period && (
              <p className="text-xs opacity-60 mt-1">
                {formatDateRange(period)}
              </p>
            )}
          </div>
          <ChevronDown
            className={`w-5 h-5 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </div>

      {/* 下拉菜单 */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowCurrentDropdown(false);
              setShowReferenceDropdown(false);
            }}
          />
          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-200 z-50 max-h-80 overflow-auto">
            {Object.entries(groupedPeriods).map(([monthKey, monthPeriods]) => (
              <div key={monthKey}>
                <div className="px-4 py-2 bg-gray-50 text-xs font-medium text-gray-500 sticky top-0">
                  {monthKey}
                </div>
                {monthPeriods.map((p) => (
                  <button
                    key={p.id}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center justify-between"
                    onClick={() => {
                      onSelect(p);
                      setShowCurrentDropdown(false);
                      setShowReferenceDropdown(false);
                    }}
                  >
                    <div>
                      <span className="font-medium">{formatPeriod(p)}</span>
                      <span className="text-xs text-gray-400 ml-2">
                        {formatDateRange(p)}
                      </span>
                    </div>
                    <span
                      className={`text-xs px-2 py-1 rounded ${getPeriodTypeColor(
                        p.periodType
                      )}`}
                    >
                      {p.periodType === 'day'
                        ? '日'
                        : p.periodType === 'week'
                        ? '周'
                        : '月'}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center gap-4">
        {/* 本期选择 */}
        <div className="flex-1">
          <PeriodCard
            title="本期"
            period={currentPeriod}
            isOpen={showCurrentDropdown}
            onToggle={() => {
              setShowCurrentDropdown(!showCurrentDropdown);
              setShowReferenceDropdown(false);
            }}
            onSelect={onCurrentChange}
            bgColor="bg-blue-50 border border-blue-100"
          />
        </div>

        {/* 交换按钮 */}
        <button
          onClick={onSwap}
          disabled={!currentPeriod || !referencePeriod || isLoading}
          className="p-3 rounded-xl bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="交换周期"
        >
          <ArrowRight className="w-5 h-5 text-gray-600" />
        </button>

        {/* 参考期选择 */}
        <div className="flex-1">
          <PeriodCard
            title="参考期"
            period={referencePeriod}
            isOpen={showReferenceDropdown}
            onToggle={() => {
              setShowReferenceDropdown(!showReferenceDropdown);
              setShowCurrentDropdown(false);
            }}
            onSelect={onReferenceChange}
            bgColor="bg-gray-50 border border-gray-200"
          />
        </div>
      </div>

      {/* 对比信息 */}
      {currentPeriod && referencePeriod && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>
                对比周期：
                {Math.ceil(
                  (new Date(currentPeriod.periodDate).getTime() -
                    new Date(referencePeriod.periodDate).getTime()) /
                    (1000 * 60 * 60 * 24 * 7)
                )}
                周
              </span>
            </div>
            <div className="text-gray-400">
              {referencePeriod.periodDate} → {currentPeriod.periodDate}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PeriodSelector;

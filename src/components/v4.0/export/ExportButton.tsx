/**
 * 数据导出功能（v4.0实战化增强版）
 * 支持导出为CSV、Excel、JSON格式
 * 核心价值：人话表头 + 作战指导 = 实战化导出
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Download,
  FileSpreadsheet,
  FileJson,
  File,
  Check,
  Loader2,
} from 'lucide-react';
import { useV4Store } from '@/stores/v4.0-store';
import type {
  ExportFormat,
  ExportOptions,
  ScoredData,
  ProductScores,
  ThreeDimFusionResult,
  OpportunityLayer,
  RedBlueOceanPoint,
} from '@/types/v4.0';

/**
 * 导出结果
 */
interface ExportResult {
  success: boolean;
  fileUrl: string;
  fileName: string;
  recordCount: number;
  exportedAt: string;
}

interface ExportButtonProps {
  disabled?: boolean;
  onExportComplete?: (result: ExportResult) => void;
}

/**
 * ✅ 人话表头映射
 * 机器可读 → 人话
 */
const HUMAN_READABLE_HEADERS: Record<string, string> = {
  // 基础信息
  'productId': '商品ID',
  'productName': '商品名称',
  'category': '类目',
  'imageUrl': '图片链接',

  // 价格信息
  'priceMedian': '参考价格(元)',

  // 销量信息
  'salesVolume': '7天销量(件)',
  'gmv': '7天GMV(元)',
  'rank': '总榜排名',

  // 评分信息
  'totalScore': '综合评分(0-100)',
  'socialBuzz': '社交爆火',
  'priceArbitrage': '价差套利',
  'marketValidation': '市场验证',
  'visualTrendMatch': '视觉趋势',
  'videoEngagement': '视频互动',
  'priceCompetitiveness': '价格竞争力',
  'growthPotential': '增长潜力',
  'reviewQuality': '评价质量',

  // 排名信息
  'influencerRank': '达人榜排名',
  'videoRank': '视频榜排名',
  'liveRank': '直播榜排名',
  'cardRank': '商品卡榜排名',
  'newRank': '新品榜排名',

  // 商机信息
  'opportunityType': '【核心策略】',
  'actionItems': '【下一步动作】',
  'confidence': '置信度(%)',
  'reasoning': '推理依据',
};

/**
 * ✅ 商机类型人话映射
 */
const OPPORTUNITY_TYPE_LABELS: Record<string, string> = {
  'dark_horse': '⚡️ 极速黑马',
  'blue_ocean': '🌊 蓝海机会',
  'red_ocean': '🔥 热卖红海',
  'live_driven': '📺 直播驱动',
};

/**
 * ✅ 行动建议格式化（多行文本）
 */
function formatActionItems(actionItems: string[]): string {
  return actionItems
    .map((action, index) => `${index + 1}. ${action}`)
    .join('\n');  // 每行一个动作
}

/**
 * 导出为CSV（✅ 人话表头版本）
 */
async function exportAsCsv(
  scoredData: ScoredData,
  options: ExportOptions
): Promise<ExportResult> {
  const { products } = scoredData;

  // 筛选数据
  let filteredProducts = products;
  if (options.filterByOpportunityType) {
    // TODO: 实现商机类型筛选
  }
  if (options.minScore) {
    filteredProducts = filteredProducts.filter((p) => p.totalScore >= options.minScore!);
  }

  // ✅ 使用人话表头
  const headers = [
    '商品ID',
    '商品名称',
    '类目',
    '参考价格(元)',
    '7天销量(件)',
    '7天GMV(元)',
    '总榜排名',
    '综合评分(0-100)',
  ];

  if (options.includeScores) {
    headers.push(
      '社交爆火',
      '价差套利',
      '市场验证',
      '视觉趋势',
      '视频互动',
      '价格竞争力',
      '增长潜力',
      '评价质量'
    );
  }

  if (options.includeOpportunityLayers) {
    headers.push(
      '【核心策略】',
      '【下一步动作】',
      '置信度(%)',
      '推理依据'
    );
  }

  const rows = filteredProducts.map((product) => {
    const row: any = {
      商品ID: product.productId,
      商品名称: product.productName,
      类目: product.category,
      参考价格元: product.priceMedian,
      7天销量件: product.salesVolume,
      7天GMV元: product.gmv,
      总榜排名: product.rank,
      综合评分0_100: product.totalScore,
    };

    if (options.includeScores) {
      Object.assign(row, {
        社交爆火: product.socialBuzz,
        价差套利: product.priceArbitrage,
        市场验证: product.marketValidation,
        视觉趋势: product.visualTrendMatch,
        视频互动: product.videoEngagement,
        价格竞争力: product.priceCompetitiveness,
        增长潜力: product.growthPotential,
        评价质量: product.reviewQuality,
      });
    }

    if (options.includeOpportunityLayers) {
      const opp = product.opportunityLayer;
      Object.assign(row, {
        核心策略: opp ? OPPORTUNITY_TYPE_LABELS[opp.opportunityType] || opp.opportunityType : '',
        下一步动作: opp ? formatActionItems(opp.actionItems) : '',
        置信度: opp ? opp.confidence : '',
        推理依据: opp ? opp.reasoning : '',
      });
    }

    return row;
  });

  // 转换为CSV字符串
  const csvString = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((header) => {
        const value = row[header];
        // 处理包含逗号或换行的值
        if (typeof value === 'string' && (value.includes(',') || value.includes('\n'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? '';
      }).join(',')
    ),
  ].join('\n');

  // 创建Blob
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const fileName = `tiktok-products-${new Date().toISOString().split('T')[0]}.csv`;

  // 下载
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);

  return {
    success: true,
    fileUrl: url,
    fileName,
    recordCount: filteredProducts.length,
    exportedAt: new Date().toISOString(),
  };
}

/**
 * 导出为JSON
 */
async function exportAsJson(
  scoredData: ScoredData,
  options: ExportOptions
): Promise<ExportResult> {
  const { products, threeDimFusion, opportunityLayers, redBlueOcean } = scoredData;

  // 筛选数据
  let filteredProducts = products;
  if (options.filterByOpportunityType) {
    // TODO: 实现商机类型筛选
  }
  if (options.minScore) {
    filteredProducts = filteredProducts.filter((p) => p.totalScore >= options.minScore!);
  }

  // 构建JSON数据
  const jsonData = {
    metadata: scoredData.metadata,
    products: filteredProducts,
    ...(options.includeThreeDimFusion && { threeDimFusion }),
    ...(options.includeOpportunityLayers && { opportunityLayers }),
    ...(options.includeOpportunityLayers && { redBlueOcean }),
  };

  // 创建Blob
  const blob = new Blob([JSON.stringify(jsonData, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const fileName = `tiktok-products-${new Date().toISOString().split('T')[0]}.json`;

  // 下载
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);

  return {
    success: true,
    fileUrl: url,
    fileName,
    recordCount: filteredProducts.length,
    exportedAt: new Date().toISOString(),
  };
}

/**
 * 导出为Excel（简化版 - 导出CSV但扩展名为.xlsx）
 */
async function exportAsExcel(
  scoredData: ScoredData,
  options: ExportOptions
): Promise<ExportResult> {
  // TODO: 集成SheetJS (xlsx)库实现真正的Excel导出
  // 现在先使用CSV替代
  const result = await exportAsCsv(scoredData, options);
  // 修改文件扩展名
  const fileName = result.fileName.replace('.csv', '.xlsx');
  return {
    ...result,
    fileName,
  };
}

export default function ExportButton({ disabled, onExportComplete }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [format, setFormat] = useState<'csv' | 'excel' | 'json' | null>(null);
  const { scoredData } = useV4Store();

  /**
   * 处理导出
   */
  const handleExport = async (exportFormat: ExportFormat) => {
    if (!scoredData) {
      alert('没有数据可导出');
      return;
    }

    setIsExporting(true);
    setFormat(exportFormat);

    try {
      // 默认导出选项
      const options: ExportOptions = {
        format: exportFormat,
        includeScores: true,
        includeThreeDimFusion: true,
        includeOpportunityLayers: true,
        filterByOpportunityType: undefined,
        minScore: undefined,
      };

      let result: ExportResult;

      switch (exportFormat) {
        case 'csv':
          result = await exportAsCsv(scoredData, options);
          break;
        case 'excel':
          result = await exportAsExcel(scoredData, options);
          break;
        case 'json':
          result = await exportAsJson(scoredData, options);
          break;
        default:
          throw new Error(`不支持的导出格式: ${exportFormat}`);
      }

      // 回调
      onExportComplete?.(result);
    } catch (error) {
      console.error('导出失败:', error);
      alert(`导出失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsExporting(false);
      setFormat(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button disabled={disabled || isExporting || !scoredData}>
          {isExporting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          {isExporting ? `导出中...` : '导出数据'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>导出实战数据表</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* CSV */}
        <DropdownMenuItem onClick={() => handleExport('csv')}>
          <FileSpreadsheet className="mr-2 h-4 w-4 text-green-600" />
          <div className="flex-1">
            <div className="font-medium">CSV（人话表头）</div>
            <div className="text-xs text-muted-foreground">Excel可直接打开</div>
          </div>
          {format === 'csv' && <Check className="h-4 w-4 text-green-600" />}
        </DropdownMenuItem>

        {/* Excel */}
        <DropdownMenuItem onClick={() => handleExport('excel')}>
          <File className="mr-2 h-4 w-4 text-blue-600" />
          <div className="flex-1">
            <div className="font-medium">Excel (.xlsx)</div>
            <div className="text-xs text-muted-foreground">作战任务书</div>
          </div>
          {format === 'excel' && <Check className="h-4 w-4 text-blue-600" />}
        </DropdownMenuItem>

        {/* JSON */}
        <DropdownMenuItem onClick={() => handleExport('json')}>
          <FileJson className="mr-2 h-4 w-4 text-purple-600" />
          <div className="flex-1">
            <div className="font-medium">JSON</div>
            <div className="text-xs text-muted-foreground">结构化数据</div>
          </div>
          {format === 'json' && <Check className="h-4 w-4 text-purple-600" />}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* 说明 */}
        <div className="px-2 py-2 text-xs text-muted-foreground">
          <p>✅ 人话表头 + 作战指导</p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

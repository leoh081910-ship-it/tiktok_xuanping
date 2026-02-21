/**
 * 红蓝海罗盘组件
 * X轴：竞争度 (0-100)
 * Y轴：机会度 (0-100)
 * 四象限：
 *   Q1 (右上): 高竞争高机会
 *   Q2 (右下): 低竞争高机会（蓝海）
 *   Q3 (左下): 低竞争低机会
 *   Q4 (左上): 高竞争低机会（红海）
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Waves,
  Flame,
  TrendingUp,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  Filter,
} from 'lucide-react';
import { useState } from 'react';

/**
 * 数据点
 */
export interface RedBlueOceanPoint {
  productId: string;
  productName: string;
  imageUrl: string;
  x: number;          // 竞争度 0-100
  y: number;          // 机会度 0-100
  quadrant: 'q1' | 'q2' | 'q3' | 'q4';
  salesVolume: number;
  label: string;
}

/**
 * 罗盘结果
 */
export interface RedBlueOceanResult {
  points: RedBlueOceanPoint[];
  quadrantCounts: {
    q1: number;  // 高竞争高机会
    q2: number;  // 低竞争高机会（蓝海）
    q3: number;  // 低竞争低机会
    q4: number;  // 高竞争低机会（红海）
  };
}

interface RedBlueOceanCompassProps {
  data: RedBlueOceanResult;
  onPointClick?: (point: RedBlueOceanPoint) => void;
  zoom?: number;
}

/**
 * 象限配置
 */
const QUADRANT_CONFIG = {
  q1: {
    label: '高竞争高机会',
    description: '头部市场，需谨慎评估',
    color: 'bg-orange-500',
    borderColor: 'border-orange-300',
    textColor: 'text-orange-700',
    icon: TrendingUp,
  },
  q2: {
    label: '蓝海市场',
    description: '低竞争高机会，优先布局',
    color: 'bg-blue-500',
    borderColor: 'border-blue-300',
    textColor: 'text-blue-700',
    icon: Waves,
  },
  q3: {
    label: '低竞争低机会',
    description: '观望区域，暂不推荐',
    color: 'bg-gray-400',
    borderColor: 'border-gray-300',
    textColor: 'text-gray-700',
    icon: AlertCircle,
  },
  q4: {
    label: '红海市场',
    description: '高竞争低机会，避免入场',
    color: 'bg-red-500',
    borderColor: 'border-red-300',
    textColor: 'text-red-700',
    icon: Flame,
  },
};

/**
 * 格式化数字
 */
function formatNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
}

export default function RedBlueOceanCompass({
  data,
  onPointClick,
  zoom = 1,
}: RedBlueOceanCompassProps) {
  const [selectedQuadrant, setSelectedQuadrant] = useState<'q1' | 'q2' | 'q3' | 'q4' | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<RedBlueOceanPoint | null>(null);

  /**
   * 筛选数据
   */
  const filteredPoints = selectedQuadrant
    ? data.points.filter((p) => p.quadrant === selectedQuadrant)
    : data.points;

  /**
   * 图表尺寸
   */
  const chartSize = 600 * zoom;
  const pointRadius = 6 * zoom;
  const padding = 60 * zoom;

  /**
   * X轴刻度
   */
  const xTicks = [0, 25, 50, 75, 100];

  /**
   * Y轴刻度
   */
  const yTicks = [0, 25, 50, 75, 100];

  /**
   * 坐标转换 (数据空间 → SVG空间)
   */
  const dataToSvg = (x: number, y: number) => {
    const svgX = padding + (x / 100) * (chartSize - 2 * padding);
    const svgY = chartSize - padding - (y / 100) * (chartSize - 2 * padding);
    return { x: svgX, y: svgY };
  };

  return (
    <div className="space-y-6">
      {/* 说明卡片 */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2">
        <CardHeader>
          <CardTitle className="text-lg">🧭 红蓝海罗盘</CardTitle>
          <CardDescription>竞争度 vs 机会度 → 识别蓝海市场</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 text-sm">
              <p className="font-semibold">X轴：竞争度 (0-100)</p>
              <p className="text-muted-foreground">
                同类产品数量、价格竞争激烈程度、市场饱和度
              </p>
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-semibold">Y轴：机会度 (0-100)</p>
              <p className="text-muted-foreground">
                综合评分、增长潜力、市场空白度、利润空间
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 象限筛选 */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedQuadrant === null ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedQuadrant(null)}
        >
          <Filter className="h-4 w-4 mr-1" />
          全部 ({data.points.length})
        </Button>
        {Object.entries(QUADRANT_CONFIG).map(([key, config]) => {
          const Icon = config.icon;
          const count = data.quadrantCounts[key as keyof typeof data.quadrantCounts];

          return (
            <Button
              key={key}
              variant={selectedQuadrant === key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedQuadrant(key as any)}
              className={selectedQuadrant === key ? config.color : ''}
            >
              <Icon className="h-4 w-4 mr-1" />
              {config.label} ({count})
            </Button>
          );
        })}
      </div>

      {/* 罗盘图表 */}
      <Card>
        <CardContent className="p-6">
          <div className="flex justify-center">
            <svg
              width={chartSize}
              height={chartSize}
              className="border border-gray-200 rounded-lg bg-white"
            >
              {/* 背景色块（四个象限） */}
              <g>
                {/* Q1: 右上 - 高竞争高机会 */}
                <rect
                  x={chartSize / 2}
                  y={padding}
                  width={chartSize / 2 - padding}
                  height={chartSize / 2 - padding}
                  fill="rgba(251, 146, 60, 0.1)"
                />
                {/* Q2: 右下 - 低竞争高机会（蓝海） */}
                <rect
                  x={chartSize / 2}
                  y={chartSize / 2}
                  width={chartSize / 2 - padding}
                  height={chartSize / 2 - padding}
                  fill="rgba(59, 130, 246, 0.1)"
                />
                {/* Q3: 左下 - 低竞争低机会 */}
                <rect
                  x={padding}
                  y={chartSize / 2}
                  width={chartSize / 2 - padding}
                  height={chartSize / 2 - padding}
                  fill="rgba(156, 163, 175, 0.1)"
                />
                {/* Q4: 左上 - 高竞争低机会（红海） */}
                <rect
                  x={padding}
                  y={padding}
                  width={chartSize / 2 - padding}
                  height={chartSize / 2 - padding}
                  fill="rgba(239, 68, 68, 0.1)"
                />
              </g>

              {/* 坐标轴 */}
              <g stroke="#666" strokeWidth="2">
                {/* X轴 */}
                <line x1={padding} y1={chartSize / 2} x2={chartSize - padding} y2={chartSize / 2} />
                {/* Y轴 */}
                <line x1={chartSize / 2} y1={padding} x2={chartSize / 2} y2={chartSize - padding} />
              </g>

              {/* X轴刻度和标签 */}
              <g fontSize="12" fill="#666" textAnchor="middle">
                {xTicks.map((tick) => {
                  const { x, y } = dataToSvg(tick, 0);
                  return (
                    <g key={tick}>
                      <line x1={x} y1={y} x2={x} y2={y + 5} stroke="#666" strokeWidth="1" />
                      <text x={x} y={y + 20}>
                        {tick}
                      </text>
                    </g>
                  );
                })}
                {/* X轴标题 */}
                <text x={chartSize - padding} y={chartSize - padding + 40} fontWeight="bold">
                  竞争度 →
                </text>
              </g>

              {/* Y轴刻度和标签 */}
              <g fontSize="12" fill="#666" textAnchor="end">
                {yTicks.map((tick) => {
                  const { x, y } = dataToSvg(0, tick);
                  return (
                    <g key={tick}>
                      <line x1={x} y1={y} x2={x - 5} y2={y} stroke="#666" strokeWidth="1" />
                      <text x={x - 10} y={y + 4}>
                        {tick}
                      </text>
                    </g>
                  );
                })}
                {/* Y轴标题 */}
                <text x={padding - 40} y={padding} fontWeight="bold">
                  ↓ 机会度
                </text>
              </g>

              {/* 象限标签 */}
              <g fontSize="14" fontWeight="bold" textAnchor="middle">
                {/* Q1 */}
                <text x={chartSize * 0.75} y={chartSize * 0.25} fill="#fb923c">
                  高竞争
                  <tspan x={chartSize * 0.75} dy="20">
                    高机会
                  </tspan>
                </text>
                {/* Q2 */}
                <text x={chartSize * 0.75} y={chartSize * 0.75} fill="#3b82f6">
                  低竞争
                  <tspan x={chartSize * 0.75} dy="20">
                    高机会（蓝海）
                  </tspan>
                </text>
                {/* Q3 */}
                <text x={chartSize * 0.25} y={chartSize * 0.75} fill="#9ca3af">
                  低竞争
                  <tspan x={chartSize * 0.25} dy="20">
                    低机会
                  </tspan>
                </text>
                {/* Q4 */}
                <text x={chartSize * 0.25} y={chartSize * 0.25} fill="#ef4444">
                  高竞争
                  <tspan x={chartSize * 0.25} dy="20">
                    低机会（红海）
                  </tspan>
                </text>
              </g>

              {/* 数据点 */}
              {filteredPoints.map((point) => {
                const { x, y } = dataToSvg(point.x, point.y);
                const config = QUADRANT_CONFIG[point.quadrant];
                const isHovered = hoveredPoint?.productId === point.pointId;

                return (
                  <g
                    key={point.productId}
                    className="cursor-pointer"
                    onClick={() => onPointClick?.(point)}
                    onMouseEnter={() => setHoveredPoint(point)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  >
                    {/* 数据点圆圈 */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? pointRadius * 1.5 : pointRadius}
                      fill={config.color.replace('bg-', '')}
                      stroke={isHovered ? '#000' : '#fff'}
                      strokeWidth={isHovered ? 2 : 1}
                      opacity={isHovered ? 1 : 0.7}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Tooltip */}
          {hoveredPoint && (
            <div className="mt-4 p-4 bg-white border rounded-lg shadow-lg max-w-sm">
              <div className="flex gap-3">
                <div className="w-16 h-16 rounded overflow-hidden bg-gray-100 flex-shrink-0">
                  {hoveredPoint.imageUrl ? (
                    <img
                      src={hoveredPoint.imageUrl}
                      alt={hoveredPoint.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                      暂无图片
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm mb-1 line-clamp-2">
                    {hoveredPoint.productName}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                    <span>销量: {formatNumber(hoveredPoint.salesVolume)}</span>
                    <span>竞争: {hoveredPoint.x}</span>
                    <span>机会: {hoveredPoint.y}</span>
                  </div>
                  <Badge
                    className={`${QUADRANT_CONFIG[hoveredPoint.quadrant].color} text-white`}
                  >
                    {QUADRANT_CONFIG[hoveredPoint.quadrant].label}
                  </Badge>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 象限统计 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.entries(QUADRANT_CONFIG).map(([key, config]) => {
          const Icon = config.icon;
          const count = data.quadrantCounts[key as keyof typeof data.quadrantCounts];

          return (
            <Card key={key} className={`${config.bgColor} ${config.borderColor} border`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`h-5 w-5 ${config.color}`} />
                  <span className={`font-semibold ${config.color}`}>{config.label}</span>
                </div>
                <p className="text-2xl font-bold mb-1">{count}</p>
                <p className="text-xs text-muted-foreground">{config.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

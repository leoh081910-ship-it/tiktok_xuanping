/**
 * 商机分层卡片组件
 * 展示4类商机：黑马/蓝海/红海/直播驱动
 * 核心价值：明确行动建议，智能决策
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Horse,
  Waves,
  Flame,
  Radio,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';

/**
 * 商机类型
 */
export type OpportunityType =
  | 'dark_horse'      // 黑马：高增长、低竞争
  | 'blue_ocean'      // 蓝海：低竞争、高评分
  | 'red_ocean'       // 红海：高销量、高竞争
  | 'live_driven';     // 直播驱动：高直播占比

/**
 * 商机数据
 */
export interface OpportunityData {
  productId: string;
  productName: string;
  imageUrl: string;
  totalSales: number;
  totalScore: number;

  // 商机分层
  opportunityType: OpportunityType;
  confidence: number;          // 置信度 0-100
  actionItems: string[];       // 行动建议
  reasoning: string;           // 推理依据

  // 详细评分
  scores: {
    socialBuzz: number;
    priceArbitrage: number;
    marketValidation: number;
    visualTrendMatch: number;
    videoEngagement: number;
    priceCompetitiveness: number;
    growthPotential: number;
    reviewQuality: number;
  };
}

/**
 * 商机类型配置
 */
const OPPORTUNITY_CONFIG: Record<
  OpportunityType,
  {
    label: string;
    description: string;
    icon: any;
    color: string;
    bgColor: string;
    borderColor: string;
    badgeColor: string;
  }
> = {
  dark_horse: {
    label: '黑马商机',
    description: '高增长、低竞争 → 快速切入，抢占市场',
    icon: Horse,
    color: 'text-green-700',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    badgeColor: 'bg-green-600',
  },
  blue_ocean: {
    label: '蓝海商机',
    description: '低竞争、高评分 → 蓝海市场，长期布局',
    icon: Waves,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    badgeColor: 'bg-blue-600',
  },
  red_ocean: {
    label: '红海商机',
    description: '高销量、高竞争 → 头部商品，谨慎入场',
    icon: Flame,
    color: 'text-red-700',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    badgeColor: 'bg-red-600',
  },
  live_driven: {
    label: '直播驱动',
    description: '直播占比>50% → BD达人合作，不要自己播',
    icon: Radio,
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    badgeColor: 'bg-purple-600',
  },
};

/**
 * 行动建议图标映射
 */
const ACTION_ICON_MAP: Record<string, any> = {
  'BD达人合作': CheckCircle2,
  '加大视频投放': TrendingUp,
  '优化商品详情': Lightbulb,
  '快速切入': ArrowRight,
  '抢占市场': TrendingUp,
  '长期布局': Waves,
  '谨慎入场': AlertCircle,
  '不要自己播': Radio,
};

interface OpportunityLayerCardProps {
  data: OpportunityData[];
  filterByType?: OpportunityType;
  limit?: number;
}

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

export default function OpportunityLayerCard({
  data,
  filterByType,
  limit = 10,
}: OpportunityLayerCardProps) {
  /**
   * 筛选数据
   */
  const filteredData = filterByType
    ? data.filter((item) => item.opportunityType === filterByType)
    : data;

  const displayData = filteredData.slice(0, limit);

  return (
    <div className="space-y-6">
      {/* 说明卡片 */}
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-2">
        <CardHeader>
          <CardTitle className="text-lg">💎 商机分层系统</CardTitle>
          <CardDescription>
            4类商机 × 明确行动建议 = 智能决策
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.entries(OPPORTUNITY_CONFIG).map(([key, config]) => {
              const Icon = config.icon;
              const count = data.filter((item) => item.opportunityType === key).length;

              return (
                <div key={key} className={`p-3 rounded-lg ${config.bgColor} ${config.borderColor} border`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className={`h-5 w-5 ${config.color}`} />
                    <span className={`font-semibold ${config.color}`}>{config.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{config.description}</p>
                  <Badge className={`${config.badgeColor} text-white`}>
                    {count}个商品
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 商机卡片列表 */}
      <div className="grid grid-cols-1 gap-6">
        {displayData.map((item) => {
          const config = OPPORTUNITY_CONFIG[item.opportunityType];
          const Icon = config.icon;

          return (
            <Card
              key={item.productId}
              className={`${config.bgColor} ${config.borderColor} border-2 overflow-hidden`}
            >
              <CardContent className="p-6">
                {/* 商品信息 + 商机标签 */}
                <div className="flex gap-4 mb-6">
                  {/* 图片 */}
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-white flex-shrink-0">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        暂无图片
                      </div>
                    )}
                  </div>

                  {/* 商品信息 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-base line-clamp-2 flex-1 mr-4">
                        {item.productName}
                      </h4>
                      <Badge className={`${config.badgeColor} text-white border-0 flex-shrink-0`}>
                        <Icon className="h-3 w-3 mr-1" />
                        {config.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-muted-foreground">总销量</span>
                      <span className="text-xl font-bold">{formatNumber(item.totalSales)}</span>
                      <span className="text-muted-foreground">|</span>
                      <span className="text-muted-foreground">综合评分</span>
                      <span className="text-xl font-bold">{item.totalScore.toFixed(0)}</span>
                      <span className="text-muted-foreground">|</span>
                      <span className="text-muted-foreground">置信度</span>
                      <span className="text-xl font-bold">{item.confidence}%</span>
                    </div>
                  </div>
                </div>

                {/* 8维度评分 */}
                <div className="mb-6 p-4 bg-white rounded-lg">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <div className="text-muted-foreground mb-1">社交爆火</div>
                      <div className="font-semibold text-blue-600">{item.scores.socialBuzz.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">价差套利</div>
                      <div className="font-semibold text-green-600">{item.scores.priceArbitrage.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">市场验证</div>
                      <div className="font-semibold text-purple-600">{item.scores.marketValidation.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">视觉趋势</div>
                      <div className="font-semibold text-orange-600">{item.scores.visualTrendMatch.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">视频互动</div>
                      <div className="font-semibold text-pink-600">{item.scores.videoEngagement.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">价格竞争力</div>
                      <div className="font-semibold text-teal-600">{item.scores.priceCompetitiveness.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">增长潜力</div>
                      <div className="font-semibold text-indigo-600">{item.scores.growthPotential.toFixed(0)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">评价质量</div>
                      <div className="font-semibold text-amber-600">{item.scores.reviewQuality.toFixed(0)}</div>
                    </div>
                  </div>
                </div>

                {/* 推理依据 */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="h-4 w-4 text-amber-600" />
                    <span className="text-sm font-semibold">推理依据</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.reasoning}</p>
                </div>

                {/* 行动建议 */}
                <div className="p-4 bg-white rounded-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-semibold">行动建议</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.actionItems.map((action, index) => {
                      const ActionIcon = ACTION_ICON_MAP[action] || ArrowRight;

                      return (
                        <Button
                          key={`${item.productId}-action-${index}`}
                          variant="outline"
                          size="sm"
                          className="h-auto py-2 px-3 text-xs"
                        >
                          <ActionIcon className="h-3 w-3 mr-1" />
                          {action}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 无数据提示 */}
      {displayData.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <p>暂无{filterByType && OPPORTUNITY_CONFIG[filterByType].label}商机数据</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

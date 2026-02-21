/**
 * 三维流量融合图表组件
 * 展示：视频带货 + 商品卡带货 + 直播带货 = 总销量
 * 核心价值：识别LIVE DRIVEN商机（直播带货占比高）
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Video, ShoppingBag, Radio, TrendingUp, AlertCircle } from 'lucide-react';

interface ThreeDimFusionData {
  productId: string;
  productName: string;
  imageUrl: string;

  // 三维流量数据
  totalSales: number;      // 总销量
  videoSales: number;      // 视频带货销量
  cardSales: number;       // 商品卡带货销量
  liveSales: number;       // 直播带货销量（推算）

  // 占比
  videoRatio: number;      // 视频占比 %
  cardRatio: number;       // 商品卡占比 %
  liveRatio: number;       // 直播占比 %

  // 商机判定
  opportunityType?: 'live_driven' | 'video_driven' | 'card_driven' | 'balanced';
  opportunityReason?: string;
}

interface ThreeDimFusionChartProps {
  data: ThreeDimFusionData[];
  limit?: number;  // 显示数量限制
}

/**
 * 商机类型配置
 */
const OPPORTUNITY_CONFIG = {
  live_driven: {
    label: '直播驱动',
    description: '直播带货占比>50%，建议BD达人合作',
    color: 'bg-green-500',
    textColor: 'text-green-700',
    icon: Radio,
  },
  video_driven: {
    label: '视频驱动',
    description: '视频带货占比>50%，建议加大视频投放',
    color: 'bg-blue-500',
    textColor: 'text-blue-700',
    icon: Video,
  },
  card_driven: {
    label: '货架驱动',
    description: '商品卡占比>50%，建议优化商品详情',
    color: 'bg-purple-500',
    textColor: 'text-purple-700',
    icon: ShoppingBag,
  },
  balanced: {
    label: '均衡发展',
    description: '三个渠道相对均衡，可持续增长',
    color: 'bg-orange-500',
    textColor: 'text-orange-700',
    icon: TrendingUp,
  },
};

/**
 * 格式化数字（1000 → 1K）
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

/**
 * 判定商机类型
 */
function detectOpportunityType(data: ThreeDimFusionData): ThreeDimFusionData['opportunityType'] {
  const { videoRatio, cardRatio, liveRatio } = data;

  if (liveRatio >= 50) return 'live_driven';
  if (videoRatio >= 50) return 'video_driven';
  if (cardRatio >= 50) return 'card_driven';
  return 'balanced';
}

/**
 * 生成商机建议
 */
function generateOpportunityReason(data: ThreeDimFusionData): string {
  const type = detectOpportunityType(data);
  const config = OPPORTUNITY_CONFIG[type];

  switch (type) {
    case 'live_driven':
      return `直播带货占比${data.liveRatio.toFixed(0)}%，${config.description}。BD达人合作，不要自己播。`;
    case 'video_driven':
      return `视频带货占比${data.videoRatio.toFixed(0)}%，${config.description}。加大视频投放预算。`;
    case 'card_driven':
      return `商品卡占比${data.cardRatio.toFixed(0)}%，${config.description}。优化商品详情页和主图。`;
    case 'balanced':
      return `视频${data.videoRatio.toFixed(0)}% + 商品卡${data.cardRatio.toFixed(0)}% + 直播${data.liveRatio.toFixed(0)}%，${config.description}。`;
  }
}

export default function ThreeDimFusionChart({ data, limit = 10 }: ThreeDimFusionChartProps) {
  /**
   * 处理数据：添加商机判定
   */
  const enrichedData = data.slice(0, limit).map((item) => ({
    ...item,
    opportunityType: detectOpportunityType(item),
    opportunityReason: generateOpportunityReason(item),
  }));

  return (
    <div className="space-y-6">
      {/* 说明卡片 */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader className="pb-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <CardTitle className="text-lg text-blue-900">
                三维流量融合分析
              </CardTitle>
              <CardDescription className="text-blue-700">
                视频榜 + 商品卡榜 + 销售总榜 → 上帝视角，识别LIVE DRIVEN商机
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* 数据卡片列表 */}
      <div className="grid grid-cols-1 gap-6">
        {enrichedData.map((item) => {
          const config = OPPORTUNITY_CONFIG[item.opportunityType!];
          const Icon = config.icon;

          return (
            <Card key={item.productId} className="overflow-hidden">
              <CardContent className="p-6">
                {/* 商品信息 */}
                <div className="flex gap-4 mb-6">
                  {/* 图片 */}
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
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

                  {/* 商品名称 + 总销量 */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-lg mb-2 line-clamp-2">
                      {item.productName}
                    </h4>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span>总销量</span>
                      <span className="text-2xl font-bold text-foreground">
                        {formatNumber(item.totalSales)}
                      </span>
                    </div>
                  </div>

                  {/* 商机标签 */}
                  <div className="flex-shrink-0">
                    <Badge className={`${config.color} text-white border-0`}>
                      <Icon className="h-4 w-4 mr-1" />
                      {config.label}
                    </Badge>
                  </div>
                </div>

                {/* 三维流量占比 */}
                <div className="space-y-3 mb-6">
                  {/* 视频带货 */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Video className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium">视频带货</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{item.videoRatio.toFixed(0)}%</span>
                        <span className="text-xs text-muted-foreground">
                          {formatNumber(item.videoSales)}
                        </span>
                      </div>
                    </div>
                    <Progress value={item.videoRatio} className="h-2" />
                  </div>

                  {/* 商品卡带货 */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <ShoppingBag className="h-4 w-4 text-purple-600" />
                        <span className="text-sm font-medium">商品卡带货</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{item.cardRatio.toFixed(0)}%</span>
                        <span className="text-xs text-muted-foreground">
                          {formatNumber(item.cardSales)}
                        </span>
                      </div>
                    </div>
                    <Progress value={item.cardRatio} className="h-2" />
                  </div>

                  {/* 直播带货 */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Radio className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">直播带货</span>
                        <Badge variant="outline" className="ml-2 text-xs">
                          推算
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{item.liveRatio.toFixed(0)}%</span>
                        <span className="text-xs text-muted-foreground">
                          {formatNumber(item.liveSales)}
                        </span>
                      </div>
                    </div>
                    <Progress value={item.liveRatio} className="h-2" />
                  </div>
                </div>

                {/* 商机建议 */}
                <div className={`p-4 rounded-lg ${config.color} bg-opacity-10`}>
                  <p className={`text-sm ${config.textColor}`}>
                    <strong className="flex items-center gap-2 mb-1">
                      <Icon className="h-4 w-4" />
                      {config.label} → {formatNumber(item.totalSales)}销量
                    </strong>
                    <span className="block mt-1">{item.opportunityReason}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 示例说明 */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2">
        <CardHeader>
          <CardTitle className="text-base">💡 核心价值</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-semibold mb-2">v3.1.5 只告诉你：</p>
              <p className="text-muted-foreground">"这个商品卖得好"</p>
            </div>
            <div>
              <p className="font-semibold mb-2">v4.0 告诉你：</p>
              <p className="text-muted-foreground">
                "这个商品100万销量 = 60万视频 + 30万直播 + 10万货架 → 直播占比90%，LIVE
                DRIVEN商机 → BD达人合作，不要自己播"
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * 机会故事卡片
 * Phase 2: 决策叙事引擎 - 核心层
 *
 * 显示个性化的商品推荐故事
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ScoredProduct } from '@/lib/v4.0/ScoringEngine';
import type { UserIntent } from '@/types/user-intent';
import { useUserIntentStore } from '@/stores/user-intent-store';
import {
  generateProductNarrative,
  generateScenarioAnalysis,
  type ScenarioAnalysis,
} from '@/utils/narrative-generator';
import { adjustProductScore } from '@/utils/intent-adaptive-scoring';
import {
  Sparkles,
  TrendingUp,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  BarChart3,
  Zap,
  Shield,
} from 'lucide-react';

// ============ 主组件 ============

interface OpportunityStoryCardProps {
  product: ScoredProduct;
  showScenarios?: boolean;
  className?: string;
}

export function OpportunityStoryCard({
  product,
  showScenarios = true,
  className = '',
}: OpportunityStoryCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState('story');

  const intent = useUserIntentStore((state) => ({
    persona: state.persona,
    goals: state.goals,
    budget: state.budget,
    riskTolerance: state.riskTolerance,
    categoryPreferences: state.categoryPreferences,
    countryPreferences: state.countryPreferences,
    createdAt: state.createdAt,
    updatedAt: state.updatedAt,
  }));

  // 生成叙事
  const narrative = generateProductNarrative(product, intent);

  // 获取调整后的评分
  const { adjustedScore, adjustmentReason } = adjustProductScore(product, intent);

  // 获取场景分析
  const scenarios = showScenarios ? generateScenarioAnalysis(product, intent) : [];

  // 获取商机类型信息
  const opportunityType = product.opportunityLayer?.opportunityType;
  const opportunityColors: Record<string, { bg: string; text: string; border: string }> = {
    dark_horse: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    blue_ocean: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    red_ocean: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    live_driven: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  };

  const colors = opportunityType ? opportunityColors[opportunityType] : null;

  return (
    <Card className={`overflow-hidden ${className}`}>
      {/* 头部 */}
      <CardHeader className={`pb-4 ${colors ? colors.bg : ''}`}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            {/* 商机类型标签 */}
            {opportunityType && (
              <Badge
                className={`mb-2 ${colors ? `${colors.bg} ${colors.text} ${colors.border}` : ''}`}
              >
                <Sparkles className="w-3 h-3 mr-1" />
                {getOpportunityTypeName(opportunityType)}
              </Badge>
            )}

            {/* 标题 */}
            <CardTitle className="text-lg leading-tight mb-2">
              {narrative.title}
            </CardTitle>

            {/* 评分展示 */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-primary">
                  {adjustedScore.toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">/ 100</span>
              </div>

              {/* 评分变化 */}
              {Math.abs(adjustedScore - product.scores.totalScore) > 0.5 && (
                <Badge
                  variant={adjustedScore > product.scores.totalScore ? 'default' : 'secondary'}
                  className="text-xs"
                >
                  {adjustedScore > product.scores.totalScore ? '+' : ''}
                  {(adjustedScore - product.scores.totalScore).toFixed(1)}
                </Badge>
              )}

              {/* 置信度 */}
              {product.opportunityLayer && (
                <div className="flex items-center text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 mr-1" />
                  置信度 {product.opportunityLayer.confidence}%
                </div>
              )}
            </div>
          </div>

          {/* 展开按钮 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </Button>
        </div>
      </CardHeader>

      {/* 内容 */}
      <CardContent className="pt-4">
        {/* 简短故事（始终显示） */}
        <p className="text-sm text-muted-foreground leading-relaxed">
          {narrative.opening}。{narrative.scoreDescription}
        </p>

        {/* 展开内容 */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="story">
                    <Lightbulb className="w-4 h-4 mr-1" />
                    机会故事
                  </TabsTrigger>
                  <TabsTrigger value="analysis">
                    <BarChart3 className="w-4 h-4 mr-1" />
                    维度分析
                  </TabsTrigger>
                  {showScenarios && (
                    <TabsTrigger value="scenarios">
                      <Target className="w-4 h-4 mr-1" />
                      场景分析
                    </TabsTrigger>
                  )}
                </TabsList>

                {/* 故事标签 */}
                <TabsContent value="story" className="mt-4 space-y-4">
                  {/* 完整故事 */}
                  <div className="bg-muted/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center">
                      <Sparkles className="w-4 h-4 mr-2 text-primary" />
                      为什么推荐这个商品
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {narrative.fullStory}
                    </p>
                  </div>

                  {/* 商机描述 */}
                  {narrative.opportunityDescription && (
                    <div className="bg-primary/5 rounded-lg p-4">
                      <h4 className="text-sm font-medium mb-2 flex items-center">
                        <Zap className="w-4 h-4 mr-2 text-primary" />
                        商机分析
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {narrative.opportunityDescription}
                      </p>
                    </div>
                  )}

                  {/* 目标匹配 */}
                  {narrative.goalMatchDescription && (
                    <div className="bg-green-50 rounded-lg p-4">
                      <h4 className="text-sm font-medium mb-2 flex items-center">
                        <Target className="w-4 h-4 mr-2 text-green-600" />
                        目标匹配
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {narrative.goalMatchDescription}
                      </p>
                    </div>
                  )}

                  {/* 亮点 */}
                  {narrative.highlights.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">核心亮点</h4>
                      <ul className="space-y-2">
                        {narrative.highlights.map((highlight, i) => (
                          <li
                            key={i}
                            className="text-sm text-muted-foreground flex items-start"
                          >
                            <CheckCircle className="w-4 h-4 mr-2 text-green-500 mt-0.5 shrink-0" />
                            {highlight}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 行动建议 */}
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      建议行动
                    </h4>
                    <ul className="space-y-2">
                      {narrative.actionItems.map((action, i) => (
                        <li
                          key={i}
                          className="text-sm text-muted-foreground flex items-start"
                        >
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center mr-2 shrink-0">
                            {i + 1}
                          </span>
                          {action}
                        </li>
                      ))}
                    </ul>
                  </div>
                </TabsContent>

                {/* 分析标签 */}
                <TabsContent value="analysis" className="mt-4">
                  <ScoreBreakdown product={product} adjustedScore={adjustedScore} />
                </TabsContent>

                {/* 场景标签 */}
                {showScenarios && (
                  <TabsContent value="scenarios" className="mt-4">
                    <ScenarioAnalysis scenarios={scenarios} />
                  </TabsContent>
                )}
              </Tabs>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 展开提示 */}
        {!isExpanded && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2 text-muted-foreground"
            onClick={() => setIsExpanded(true)}
          >
            <ChevronDown className="w-4 h-4 mr-1" />
            查看完整分析
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// ============ 子组件 ============

/**
 * 评分细分
 */
function ScoreBreakdown({
  product,
  adjustedScore,
}: {
  product: ScoredProduct;
  adjustedScore: number;
}) {
  const scores = product.scores;

  const dimensions = [
    { key: 'socialBuzz', name: '社交爆火', weight: 0.25, value: scores.socialBuzz },
    { key: 'priceArbitrage', name: '价差套利', weight: 0.20, value: scores.priceArbitrage },
    { key: 'marketValidation', name: '市场验证', weight: 0.15, value: scores.marketValidation },
    { key: 'visualTrendMatch', name: '视觉趋势', weight: 0.10, value: scores.visualTrendMatch },
    { key: 'videoEngagement', name: '视频互动', weight: 0.10, value: scores.videoEngagement },
    { key: 'priceCompetitiveness', name: '价格竞争力', weight: 0.10, value: scores.priceCompetitiveness },
    { key: 'growthPotential', name: '增长潜力', weight: 0.05, value: scores.growthPotential },
    { key: 'reviewQuality', name: '评价质量', weight: 0.05, value: scores.reviewQuality },
  ];

  return (
    <div className="space-y-3">
      {dimensions.map((dim) => (
        <div key={dim.key}>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-muted-foreground">
              {dim.name}
              <span className="text-xs ml-1">({Math.round(dim.weight * 100)}%)</span>
            </span>
            <span className="font-medium">{dim.value.toFixed(1)}</span>
          </div>
          <Progress value={dim.value} className="h-1.5" />
        </div>
      ))}

      <div className="pt-3 border-t">
        <div className="flex justify-between text-sm">
          <span className="font-medium">综合评分</span>
          <span className="font-bold text-primary">{adjustedScore.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * 场景分析
 */
function ScenarioAnalysis({ scenarios }: { scenarios: ScenarioAnalysis[] }) {
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low':
        return 'text-green-600 bg-green-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'high':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getRiskLabel = (risk: string) => {
    switch (risk) {
      case 'low':
        return '低风险';
      case 'medium':
        return '中等风险';
      case 'high':
        return '高风险';
      default:
        return '未知';
    }
  };

  return (
    <ScrollArea className="h-[300px]">
      <div className="space-y-3 pr-4">
        {scenarios.map((scenario, i) => (
          <Card key={i} className="border-l-4 border-l-primary">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-medium flex items-center">
                  <Target className="w-4 h-4 mr-2 text-primary" />
                  {scenario.scenario}
                </h4>
                <Badge className={getRiskColor(scenario.riskLevel)}>
                  {getRiskLabel(scenario.riskLevel)}
                </Badge>
              </div>

              <p className="text-sm text-muted-foreground mb-2">
                {scenario.description}
              </p>

              <div className="bg-muted/50 rounded p-2 mb-2">
                <p className="text-sm">
                  <span className="font-medium">预期结果：</span>
                  {scenario.expectedOutcome}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  {scenario.timeline}
                </div>
                <div className="flex items-center">
                  <Shield className="w-3 h-3 mr-1" />
                  置信度 {scenario.confidence.toFixed(0)}%
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </ScrollArea>
  );
}

// ============ 辅助函数 ============

function getOpportunityTypeName(type: string): string {
  const names: Record<string, string> = {
    dark_horse: '黑马机会',
    blue_ocean: '蓝海机会',
    red_ocean: '红海市场',
    live_driven: '直播驱动',
  };
  return names[type] || type;
}

export default OpportunityStoryCard;

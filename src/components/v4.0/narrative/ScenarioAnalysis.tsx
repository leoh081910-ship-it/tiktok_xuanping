/**
 * 场景分析组件
 * Phase 2: 决策叙事引擎 - 核心层
 *
 * "如果...会怎样"场景分析
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import type { ScoredProduct } from '@/lib/v4.0/ScoringEngine';
import type { UserIntent } from '@/types/user-intent';
import { useUserIntentStore } from '@/stores/user-intent-store';
import { generateScenarioAnalysis, type ScenarioAnalysis } from '@/utils/narrative-generator';
import {
  Target,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  HelpCircle,
  ChevronRight,
  BarChart3,
  Lightbulb,
} from 'lucide-react';

// ============ 主组件 ============

interface ScenarioAnalysisPanelProps {
  product: ScoredProduct;
  className?: string;
}

export function ScenarioAnalysisPanel({
  product,
  className = '',
}: ScenarioAnalysisPanelProps) {
  const [selectedScenario, setSelectedScenario] = useState<ScenarioAnalysis | null>(null);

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

  // 生成场景分析
  const scenarios = generateScenarioAnalysis(product, intent);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg flex items-center">
          <Target className="w-5 h-5 mr-2 text-primary" />
          "如果...会怎样"场景分析
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scenarios.map((scenario, index) => (
            <ScenarioCard
              key={index}
              scenario={scenario}
              isSelected={selectedScenario?.scenario === scenario.scenario}
              onClick={() => setSelectedScenario(scenario)}
            />
          ))}
        </div>

        {/* 选中场景的详细分析 */}
        {selectedScenario && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            <ScenarioDetail scenario={selectedScenario} product={product} />
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

// ============ 场景卡片 ============

interface ScenarioCardProps {
  scenario: ScenarioAnalysis;
  isSelected: boolean;
  onClick: () => void;
}

function ScenarioCard({ scenario, isSelected, onClick }: ScenarioCardProps) {
  const getRiskStyles = (risk: string) => {
    switch (risk) {
      case 'low':
        return {
          border: 'border-green-200',
          bg: 'bg-green-50',
          badge: 'bg-green-100 text-green-700',
          icon: 'text-green-500',
        };
      case 'medium':
        return {
          border: 'border-yellow-200',
          bg: 'bg-yellow-50',
          badge: 'bg-yellow-100 text-yellow-700',
          icon: 'text-yellow-500',
        };
      case 'high':
        return {
          border: 'border-red-200',
          bg: 'bg-red-50',
          badge: 'bg-red-100 text-red-700',
          icon: 'text-red-500',
        };
      default:
        return {
          border: 'border-gray-200',
          bg: 'bg-gray-50',
          badge: 'bg-gray-100 text-gray-700',
          icon: 'text-gray-500',
        };
    }
  };

  const styles = getRiskStyles(scenario.riskLevel);

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card
        className={`cursor-pointer transition-all ${
          isSelected
            ? `ring-2 ring-primary ${styles.border}`
            : `hover:border-primary/50 ${styles.border}`
        }`}
        onClick={onClick}
      >
        <CardContent className={`p-4 ${isSelected ? styles.bg : ''}`}>
          <div className="flex items-start justify-between mb-2">
            <h4 className="font-medium">{scenario.scenario}</h4>
            <Badge className={styles.badge}>
              {getRiskLabel(scenario.riskLevel)}
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground mb-3">
            {scenario.description}
          </p>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center">
              <Clock className="w-3 h-3 mr-1" />
              {scenario.timeline}
            </div>
            <div className="flex items-center">
              <BarChart3 className="w-3 h-3 mr-1" />
              置信度 {scenario.confidence.toFixed(0)}%
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ============ 场景详情 ============

interface ScenarioDetailProps {
  scenario: ScenarioAnalysis;
  product: ScoredProduct;
}

function ScenarioDetail({ scenario, product }: ScenarioDetailProps) {
  // 根据场景生成具体的决策建议
  const getDecisionAdvice = () => {
    switch (scenario.scenario) {
      case '立即入场':
        return {
          pros: [
            '抢占先机，获得先发优势',
            '在竞争对手进入前建立客户基础',
            '可能获得平台的早期流量扶持',
          ],
          cons: [
            '市场验证不足，风险较高',
            '可能需要快速调整策略',
            '库存积压风险',
          ],
          action: '建议小批量快速测试，验证市场反应后再扩大规模',
        };
      case '观察等待':
        return {
          pros: [
            '降低决策风险',
            '有更多数据支撑判断',
            '避免盲目跟风',
          ],
          cons: [
            '可能错过最佳入场时机',
            '竞争对手可能抢先',
            '市场热度可能下降',
          ],
          action: '设置价格监控，当达到心理价位时果断出手',
        };
      case '小批量测试':
        return {
          pros: [
            '以最小成本验证市场',
            '可以及时调整策略',
            '积累实战经验',
          ],
          cons: [
            '可能错失批量采购的价格优势',
            '测试样本小，结论可能不准确',
            '物流成本占比高',
          ],
          action: '制定明确的测试指标（点击率、转化率），达到标准后再扩大',
        };
      case '放弃观望':
        return {
          pros: [
            '避免潜在损失',
            '将资源投入到更好的机会',
            '保持观望，等待更好的时机',
          ],
          cons: [
            '可能错过机会',
            '机会成本',
            '需要持续关注市场',
          ],
          action: '将此商品加入观察清单，定期评估',
        };
      default:
        return { pros: [], cons: [], action: '' };
    }
  };

  const advice = getDecisionAdvice();

  return (
    <Card className="border-l-4 border-l-primary">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            <Lightbulb className="w-5 h-5 mr-2 text-primary" />
            {scenario.scenario} - 详细分析
          </CardTitle>
          <Badge
            className={
              scenario.riskLevel === 'low'
                ? 'bg-green-100 text-green-700'
                : scenario.riskLevel === 'medium'
                ? 'bg-yellow-100 text-yellow-700'
                : 'bg-red-100 text-red-700'
            }
          >
            {getRiskLabel(scenario.riskLevel)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 预期结果 */}
        <div className="bg-primary/5 rounded-lg p-4">
          <h4 className="font-medium mb-2 flex items-center">
            <TrendingUp className="w-4 h-4 mr-2 text-primary" />
            预期结果
          </h4>
          <p className="text-sm text-muted-foreground">
            {scenario.expectedOutcome}
          </p>
        </div>

        {/* 利弊分析 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-medium mb-2 flex items-center text-green-600">
              <CheckCircle className="w-4 h-4 mr-2" />
              优势
            </h4>
            <ul className="space-y-1">
              {advice.pros.map((pro, i) => (
                <li
                  key={i}
                  className="text-sm text-muted-foreground flex items-start"
                >
                  <span className="text-green-500 mr-2">+</span>
                  {pro}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-medium mb-2 flex items-center text-red-600">
              <XCircle className="w-4 h-4 mr-2" />
              劣势
            </h4>
            <ul className="space-y-1">
              {advice.cons.map((con, i) => (
                <li
                  key={i}
                  className="text-sm text-muted-foreground flex items-start"
                >
                  <span className="text-red-500 mr-2">-</span>
                  {con}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 行动建议 */}
        <div className="bg-muted rounded-lg p-4">
          <h4 className="font-medium mb-2 flex items-center">
            <Target className="w-4 h-4 mr-2" />
            具体行动建议
          </h4>
          <p className="text-sm text-muted-foreground">{advice.action}</p>
        </div>

        {/* 时间线和置信度 */}
        <div className="flex items-center justify-between text-sm text-muted-foreground pt-4 border-t">
          <div className="flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            时间线：{scenario.timeline}
          </div>
          <div className="flex items-center">
            <BarChart3 className="w-4 h-4 mr-2" />
            置信度
            <Progress value={scenario.confidence} className="w-20 h-2 ml-2" />
            <span className="ml-2">{scenario.confidence.toFixed(0)}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============ 对比分析组件 ============

interface ComparisonScenarioProps {
  productA: ScoredProduct;
  productB: ScoredProduct;
}

export function ComparisonScenario({ productA, productB }: ComparisonScenarioProps) {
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

  const scenariosA = generateScenarioAnalysis(productA, intent);
  const scenariosB = generateScenarioAnalysis(productB, intent);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <BarChart3 className="w-4 h-4 mr-2" />
          对比场景分析
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>场景对比分析</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 mt-4">
          {/* 商品A的场景 */}
          <div>
            <h4 className="font-medium mb-3 text-sm">
              {productA.title.substring(0, 20)}...
            </h4>
            <div className="space-y-2">
              {scenariosA.slice(0, 3).map((scenario, i) => (
                <div
                  key={i}
                  className="text-xs p-2 rounded bg-muted"
                >
                  <div className="font-medium">{scenario.scenario}</div>
                  <div className="text-muted-foreground mt-1">
                    {scenario.expectedOutcome.substring(0, 50)}...
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 商品B的场景 */}
          <div>
            <h4 className="font-medium mb-3 text-sm">
              {productB.title.substring(0, 20)}...
            </h4>
            <div className="space-y-2">
              {scenariosB.slice(0, 3).map((scenario, i) => (
                <div
                  key={i}
                  className="text-xs p-2 rounded bg-muted"
                >
                  <div className="font-medium">{scenario.scenario}</div>
                  <div className="text-muted-foreground mt-1">
                    {scenario.expectedOutcome.substring(0, 50)}...
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============ 辅助函数 ============

function getRiskLabel(risk: string): string {
  const labels: Record<string, string> = {
    low: '低风险',
    medium: '中等风险',
    high: '高风险',
  };
  return labels[risk] || risk;
}

export default ScenarioAnalysisPanel;

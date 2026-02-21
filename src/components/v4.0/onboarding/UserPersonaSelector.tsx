/**
 * 用户画像选择器
 * Phase 1: 用户意图识别系统 - 基础层
 *
 * 让用户选择自己的身份画像和目标
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  USER_PERSONAS,
  USER_GOALS,
  BUDGET_RANGES,
  RISK_TOLERANCES,
  type UserPersona,
  type UserGoal,
  type BudgetRange,
  type RiskTolerance,
} from '@/types/user-intent';
import { useUserIntentStore } from '@/stores/user-intent-store';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Target,
  Wallet,
  Shield,
  TrendingUp,
  Package,
  Globe,
} from 'lucide-react';

// ============ 步骤定义 ============

type OnboardingStep = 'persona' | 'goals' | 'budget' | 'risk' | 'preferences' | 'summary';

interface StepConfig {
  id: OnboardingStep;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const STEPS: StepConfig[] = [
  {
    id: 'persona',
    title: '选择您的身份',
    description: '让我们了解您当前的经验水平',
    icon: <Sparkles className="w-5 h-5" />,
  },
  {
    id: 'goals',
    title: '设定您的目标',
    description: '您希望通过选品实现什么',
    icon: <Target className="w-5 h-5" />,
  },
  {
    id: 'budget',
    title: '预算范围',
    description: '您计划投入多少资金',
    icon: <Wallet className="w-5 h-5" />,
  },
  {
    id: 'risk',
    title: '风险偏好',
    description: '您愿意承担多大的风险',
    icon: <Shield className="w-5 h-5" />,
  },
  {
    id: 'preferences',
    title: '偏好设置',
    description: '选择您感兴趣的类目和地区',
    icon: <Package className="w-5 h-5" />,
  },
  {
    id: 'summary',
    title: '确认您的选择',
    description: '系统将基于这些信息为您定制推荐',
    icon: <Check className="w-5 h-5" />,
  },
];

// ============ 主组件 ============

interface UserPersonaSelectorProps {
  onComplete?: () => void;
  onSkip?: () => void;
}

export function UserPersonaSelector({ onComplete, onSkip }: UserPersonaSelectorProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('persona');
  const [selectedPersona, setSelectedPersona] = useState<UserPersona | null>(null);
  const [selectedGoals, setSelectedGoals] = useState<UserGoal[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<BudgetRange>('medium');
  const [selectedRisk, setSelectedRisk] = useState<RiskTolerance>('moderate');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);

  const {
    setPersona,
    setGoals,
    setBudget,
    setRiskTolerance,
    setCategoryPreferences,
    setCountryPreferences,
    completeOnboarding,
    getDynamicWeights,
    getRecommendationExplanation,
  } = useUserIntentStore();

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep);
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100;

  // ============ 步骤导航 ============

  const goToNextStep = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < STEPS.length) {
      setCurrentStep(STEPS[nextIndex].id);
    }
  };

  const goToPrevStep = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(STEPS[prevIndex].id);
    }
  };

  const handleComplete = () => {
    // 保存所有选择
    if (selectedPersona) setPersona(selectedPersona);
    setGoals(selectedGoals);
    setBudget(selectedBudget);
    setRiskTolerance(selectedRisk);
    setCategoryPreferences(selectedCategories);
    setCountryPreferences(selectedCountries);
    completeOnboarding();
    onComplete?.();
  };

  // ============ 渲染各步骤 ============

  const renderStep = () => {
    switch (currentStep) {
      case 'persona':
        return (
          <PersonaStep
            selected={selectedPersona}
            onSelect={setSelectedPersona}
          />
        );
      case 'goals':
        return (
          <GoalsStep
            selected={selectedGoals}
            onSelect={setSelectedGoals}
            persona={selectedPersona}
          />
        );
      case 'budget':
        return (
          <BudgetStep
            selected={selectedBudget}
            onSelect={setSelectedBudget}
          />
        );
      case 'risk':
        return (
          <RiskStep
            selected={selectedRisk}
            onSelect={setSelectedRisk}
          />
        );
      case 'preferences':
        return (
          <PreferencesStep
            selectedCategories={selectedCategories}
            onSelectCategories={setSelectedCategories}
            selectedCountries={selectedCountries}
            onSelectCountries={setSelectedCountries}
          />
        );
      case 'summary':
        return (
          <SummaryStep
            persona={selectedPersona}
            goals={selectedGoals}
            budget={selectedBudget}
            risk={selectedRisk}
            categories={selectedCategories}
            countries={selectedCountries}
          />
        );
      default:
        return null;
    }
  };

  // ============ 是否可以继续 ============

  const canProceed = () => {
    switch (currentStep) {
      case 'persona':
        return selectedPersona !== null;
      case 'goals':
        return selectedGoals.length > 0;
      case 'budget':
      case 'risk':
      case 'preferences':
        return true;
      case 'summary':
        return true;
      default:
        return false;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6">
      {/* 进度条 */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-muted-foreground">
            步骤 {currentStepIndex + 1} / {STEPS.length}
          </span>
          <span className="text-sm font-medium">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* 步骤标题 */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-4">
          {STEPS[currentStepIndex].icon}
        </div>
        <h2 className="text-2xl font-bold mb-2">{STEPS[currentStepIndex].title}</h2>
        <p className="text-muted-foreground">{STEPS[currentStepIndex].description}</p>
      </div>

      {/* 步骤内容 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {/* 导航按钮 */}
      <div className="flex justify-between mt-8">
        <div>
          {currentStepIndex > 0 ? (
            <Button variant="outline" onClick={goToPrevStep}>
              <ChevronLeft className="w-4 h-4 mr-2" />
              上一步
            </Button>
          ) : (
            <Button variant="ghost" onClick={onSkip}>
              跳过引导
            </Button>
          )}
        </div>

        <div className="flex gap-2">
          {currentStep === 'summary' ? (
            <Button onClick={handleComplete} className="bg-gradient-to-r from-primary to-primary/80">
              <Sparkles className="w-4 h-4 mr-2" />
              开始使用
            </Button>
          ) : (
            <Button onClick={goToNextStep} disabled={!canProceed()}>
              下一步
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ 步骤组件 ============

function PersonaStep({
  selected,
  onSelect,
}: {
  selected: UserPersona | null;
  onSelect: (persona: UserPersona) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {(Object.keys(USER_PERSONAS) as UserPersona[]).map((persona) => {
        const details = USER_PERSONAS[persona];
        const isSelected = selected === persona;

        return (
          <motion.div
            key={persona}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              className={`cursor-pointer transition-all ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'hover:border-primary/50'
              }`}
              onClick={() => onSelect(persona)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{details.icon}</span>
                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                </div>
                <CardTitle className="text-lg">{details.name}</CardTitle>
                <CardDescription>{details.experienceLevel}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  {details.description}
                </p>
                <ul className="space-y-1">
                  {details.characteristics.slice(0, 2).map((char, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start">
                      <span className="text-primary mr-1">•</span>
                      {char}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function GoalsStep({
  selected,
  onSelect,
  persona,
}: {
  selected: UserGoal[];
  onSelect: (goals: UserGoal[]) => void;
  persona: UserPersona | null;
}) {
  const toggleGoal = (goal: UserGoal) => {
    if (selected.includes(goal)) {
      onSelect(selected.filter((g) => g !== goal));
    } else {
      onSelect([...selected, goal]);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {(Object.keys(USER_GOALS) as UserGoal[]).map((goal) => {
        const details = USER_GOALS[goal];
        const isSelected = selected.includes(goal);
        const isSuitable = persona ? details.suitableFor.includes(persona) : true;

        return (
          <motion.div
            key={goal}
            whileHover={{ scale: isSuitable ? 1.02 : 1 }}
            whileTap={{ scale: isSuitable ? 0.98 : 1 }}
          >
            <Card
              className={`cursor-pointer transition-all ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : isSuitable
                  ? 'hover:border-primary/50'
                  : 'opacity-50 cursor-not-allowed'
              }`}
              onClick={() => isSuitable && toggleGoal(goal)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{details.icon}</span>
                  <div className="flex gap-2">
                    {!isSuitable && (
                      <Badge variant="secondary" className="text-xs">
                        不适合当前身份
                      </Badge>
                    )}
                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                </div>
                <CardTitle className="text-lg">{details.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {details.description}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function BudgetStep({
  selected,
  onSelect,
}: {
  selected: BudgetRange;
  onSelect: (budget: BudgetRange) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {(Object.keys(BUDGET_RANGES) as BudgetRange[]).map((budget) => {
        const details = BUDGET_RANGES[budget];
        const isSelected = selected === budget;

        return (
          <motion.div
            key={budget}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              className={`cursor-pointer transition-all text-center ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'hover:border-primary/50'
              }`}
              onClick={() => onSelect(budget)}
            >
              <CardHeader>
                <div className="text-4xl mb-2">{details.icon}</div>
                <CardTitle className="text-lg">{details.label}</CardTitle>
                <CardDescription>{details.amount}</CardDescription>
              </CardHeader>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function RiskStep({
  selected,
  onSelect,
}: {
  selected: RiskTolerance;
  onSelect: (risk: RiskTolerance) => void;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {(Object.keys(RISK_TOLERANCES) as RiskTolerance[]).map((risk) => {
        const details = RISK_TOLERANCES[risk];
        const isSelected = selected === risk;

        return (
          <motion.div
            key={risk}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              className={`cursor-pointer transition-all ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'hover:border-primary/50'
              }`}
              onClick={() => onSelect(risk)}
            >
              <CardHeader className="text-center">
                <div className="text-4xl mb-2">{details.icon}</div>
                <CardTitle className="text-lg">{details.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground text-center">
                  {details.description}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

function PreferencesStep({
  selectedCategories,
  onSelectCategories,
  selectedCountries,
  onSelectCountries,
}: {
  selectedCategories: string[];
  onSelectCategories: (categories: string[]) => void;
  selectedCountries: string[];
  onSelectCountries: (countries: string[]) => void;
}) {
  // 示例类目
  const categories = [
    '美妆护肤',
    '服装配饰',
    '家居生活',
    '数码电子',
    '食品饮料',
    '母婴用品',
    '运动户外',
    '宠物用品',
  ];

  // 示例国家
  const countries = [
    { code: 'SG', name: '新加坡', flag: '🇸🇬' },
    { code: 'MY', name: '马来西亚', flag: '🇲🇾' },
    { code: 'TH', name: '泰国', flag: '🇹🇭' },
    { code: 'VN', name: '越南', flag: '🇻🇳' },
    { code: 'PH', name: '菲律宾', flag: '🇵🇭' },
    { code: 'ID', name: '印尼', flag: '🇮🇩' },
  ];

  const toggleCategory = (category: string) => {
    if (selectedCategories.includes(category)) {
      onSelectCategories(selectedCategories.filter((c) => c !== category));
    } else {
      onSelectCategories([...selectedCategories, category]);
    }
  };

  const toggleCountry = (country: string) => {
    if (selectedCountries.includes(country)) {
      onSelectCountries(selectedCountries.filter((c) => c !== country));
    } else {
      onSelectCountries([...selectedCountries, country]);
    }
  };

  return (
    <div className="space-y-6">
      {/* 类目偏好 */}
      <div>
        <h3 className="text-sm font-medium mb-3 flex items-center">
          <Package className="w-4 h-4 mr-2" />
          感兴趣的类目（可多选）
        </h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Badge
              key={category}
              variant={selectedCategories.includes(category) ? 'default' : 'outline'}
              className="cursor-pointer px-3 py-1.5 text-sm"
              onClick={() => toggleCategory(category)}
            >
              {selectedCategories.includes(category) && (
                <Check className="w-3 h-3 mr-1" />
              )}
              {category}
            </Badge>
          ))}
        </div>
      </div>

      {/* 国家偏好 */}
      <div>
        <h3 className="text-sm font-medium mb-3 flex items-center">
          <Globe className="w-4 h-4 mr-2" />
          目标市场（可多选）
        </h3>
        <div className="flex flex-wrap gap-2">
          {countries.map((country) => (
            <Badge
              key={country.code}
              variant={selectedCountries.includes(country.code) ? 'default' : 'outline'}
              className="cursor-pointer px-3 py-1.5 text-sm"
              onClick={() => toggleCountry(country.code)}
            >
              {selectedCountries.includes(country.code) && (
                <Check className="w-3 h-3 mr-1" />
              )}
              <span className="mr-1">{country.flag}</span>
              {country.name}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

function SummaryStep({
  persona,
  goals,
  budget,
  risk,
  categories,
  countries,
}: {
  persona: UserPersona | null;
  goals: UserGoal[];
  budget: BudgetRange;
  risk: RiskTolerance;
  categories: string[];
  countries: string[];
}) {
  if (!persona) return null;

  const personaDetails = USER_PERSONAS[persona];
  const budgetDetails = BUDGET_RANGES[budget];
  const riskDetails = RISK_TOLERANCES[risk];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Sparkles className="w-5 h-5 mr-2 text-primary" />
            您的选品画像
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 身份 */}
          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-muted-foreground">身份</span>
            <div className="flex items-center">
              <span className="text-2xl mr-2">{personaDetails.icon}</span>
              <span className="font-medium">{personaDetails.name}</span>
            </div>
          </div>

          {/* 目标 */}
          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-muted-foreground">目标</span>
            <div className="flex gap-2">
              {goals.map((goal) => (
                <Badge key={goal} variant="secondary">
                  {USER_GOALS[goal].icon} {USER_GOALS[goal].name}
                </Badge>
              ))}
            </div>
          </div>

          {/* 预算 */}
          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-muted-foreground">预算</span>
            <div className="flex items-center">
              <span className="mr-2">{budgetDetails.icon}</span>
              <span className="font-medium">{budgetDetails.amount}</span>
            </div>
          </div>

          {/* 风险偏好 */}
          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-muted-foreground">风险偏好</span>
            <div className="flex items-center">
              <span className="mr-2">{riskDetails.icon}</span>
              <span className="font-medium">{riskDetails.label}</span>
            </div>
          </div>

          {/* 类目偏好 */}
          {categories.length > 0 && (
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">感兴趣的类目</span>
              <div className="flex gap-1 flex-wrap justify-end">
                {categories.map((cat) => (
                  <Badge key={cat} variant="outline" className="text-xs">
                    {cat}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* 国家偏好 */}
          {countries.length > 0 && (
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">目标市场</span>
              <div className="flex gap-1">
                {countries.map((code) => (
                  <Badge key={code} variant="outline" className="text-xs">
                    {code}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 系统提示 */}
      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <div className="flex items-start">
          <TrendingUp className="w-5 h-5 text-primary mr-3 mt-0.5" />
          <div>
            <h4 className="font-medium text-sm mb-1">系统将为您定制推荐</h4>
            <p className="text-sm text-muted-foreground">
              基于您的选择，系统将调整评分权重，优先展示符合您身份和目标的商品机会。
              您可以在设置中随时修改这些偏好。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserPersonaSelector;

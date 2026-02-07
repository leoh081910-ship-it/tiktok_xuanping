import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, DollarSign, CheckCircle } from 'lucide-react';

interface ScoreBreakdownProps {
  fusionScore?: number;
  socialViralScore?: number;
  arbitrageScore?: number;
  marketValidationScore?: number;
  isSuperOpportunity?: boolean;
  isViralPotential?: boolean;
  isArbitrageOpportunity?: boolean;
}

export function ScoreBreakdown({
  fusionScore = 0,
  socialViralScore = 0,
  arbitrageScore = 0,
  marketValidationScore = 0,
  isSuperOpportunity = false,
  isViralPotential = false,
  isArbitrageOpportunity = false,
}: ScoreBreakdownProps) {
  return (
    <div className="space-y-2 mt-3">
      {/* 超级机会商品标签 */}
      {isSuperOpportunity && (
        <Badge className="w-full justify-center bg-gradient-to-r from-purple-600 to-pink-600 text-white py-1.5 text-sm font-semibold">
          🏆 超级机会商品 {fusionScore}/100
        </Badge>
      )}

      {/* 三维度得分 */}
      <div className="space-y-2">
        {/* 社交爆火 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-orange-600 dark:text-orange-400">
              <TrendingUp className="h-3 w-3" />
              社交爆火
            </span>
            <span className="font-semibold text-orange-600 dark:text-orange-400">
              {socialViralScore}/50 ({Math.round(socialViralScore / 50 * 100)}%)
            </span>
          </div>
          <Progress
            value={socialViralScore}
            max={50}
            className="h-2"
            // @ts-ignore - custom color prop
            style={{
              '--progress-background': 'rgb(251 146 60 / 1)',
            }}
          />
        </div>

        {/* 价差套利 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
              <DollarSign className="h-3 w-3" />
              价差套利
            </span>
            <span className="font-semibold text-green-600 dark:text-green-400">
              {arbitrageScore}/30 ({Math.round(arbitrageScore / 30 * 100)}%)
            </span>
          </div>
          <Progress
            value={arbitrageScore}
            max={30}
            className="h-2"
            // @ts-ignore - custom color prop
            style={{
              '--progress-background': 'rgb(34 197 94 / 1)',
            }}
          />
        </div>

        {/* 市场验证 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
              <CheckCircle className="h-3 w-3" />
              市场验证
            </span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {marketValidationScore}/20 ({Math.round(marketValidationScore / 20 * 100)}%)
            </span>
          </div>
          <Progress
            value={marketValidationScore}
            max={20}
            className="h-2"
            // @ts-ignore - custom color prop
            style={{
              '--progress-background': 'rgb(37 99 235 / 1)',
            }}
          />
        </div>
      </div>

      {/* 机会标签 */}
      <div className="flex flex-wrap gap-1 pt-1">
        {isViralPotential && (
          <Badge variant="secondary" className="text-xs">
            🔥 病毒潜力
          </Badge>
        )}
        {isArbitrageOpportunity && (
          <Badge variant="secondary" className="text-xs">
            💎 套利机会
          </Badge>
        )}
      </div>
    </div>
  );
}
